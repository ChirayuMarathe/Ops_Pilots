import axios from 'axios';

const MODE_STORAGE_KEY = 'opspilot_transport_mode';
const TOKEN_STORAGE_KEY = 'opspilot_token';
const USER_STORAGE_KEY = 'opspilot_user';

const unauthorizedListeners = new Set();

function isLocalHostname(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export function normalizeApiUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (cleaned.endsWith('/api/v1')) return cleaned;
  return `${cleaned}/api/v1`;
}

export function isBackendConfigured() {
  const configured = normalizeApiUrl(import.meta.env.VITE_API_URL);
  if (configured) return true;
  if (typeof window === 'undefined') return true;
  return isLocalHostname(window.location.hostname);
}

export function resolveApiBaseUrl() {
  const configured = normalizeApiUrl(import.meta.env.VITE_API_URL);
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    if (isLocalHostname(window.location.hostname)) {
      return 'http://localhost:8000/api/v1';
    }
    return `${window.location.origin.replace(/\/+$/, '')}/api/v1`;
  }

  return 'http://localhost:8000/api/v1';
}

export function resolveWebhookUrl() {
  return `${resolveApiBaseUrl()}/github/webhooks`;
}

export function getTransportMode() {
  try {
    return localStorage.getItem(MODE_STORAGE_KEY) === 'sandbox' ? 'sandbox' : 'live';
  } catch {
    return 'live';
  }
}

export function setTransportMode(mode) {
  const normalized = mode === 'sandbox' ? 'sandbox' : 'live';
  try {
    localStorage.setItem(MODE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage failures in restricted contexts
  }
  return normalized;
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export function emitUnauthorized() {
  clearStoredSession();
  unauthorizedListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Isolate listener errors
    }
  });
}

export async function checkBackendReachability() {
  const apiUrl = resolveApiBaseUrl();
  const configured = isBackendConfigured();

  if (!configured) {
    return {
      reachable: false,
      status: 'unconfigured',
      apiUrl,
      message:
        'Remote frontend detected without VITE_API_URL configured. Deploy your FastAPI backend and set VITE_API_URL, or explore with Sandbox Demo Mode.',
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(`${apiUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        reachable: false,
        status: 'unreachable',
        apiUrl,
        message: `Backend health endpoint responded with HTTP ${res.status}.`,
      };
    }

    const payload = await res.json().catch(() => ({}));
    return {
      reachable: true,
      status: 'online',
      apiUrl,
      database: payload.database || 'ok',
      message: 'Backend API connected and healthy.',
    };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      reachable: false,
      status: 'unreachable',
      apiUrl,
      message:
        err?.name === 'AbortError'
          ? `Backend request to ${apiUrl} timed out.`
          : `Unable to reach backend at ${apiUrl}. Ensure FastAPI is running and CORS allows this origin.`,
    };
  }
}

export function describeTransportError(err, fallback = 'Request failed. Please try again.') {
  if (err?.response?.data?.detail) {
    return err.response.data.detail;
  }
  if (!err?.response) {
    const apiUrl = resolveApiBaseUrl();
    return `Network or CORS error connecting to ${apiUrl}. Verify the backend server is online and CORS_ORIGINS includes this domain, or launch Sandbox Demo Mode.`;
  }
  return err?.message || fallback;
}

export function createLiveHttpClient() {
  const client = axios.create({
    baseURL: resolveApiBaseUrl(),
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use(
    (config) => {
      try {
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Ignore storage read failures
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error?.response?.status === 401) {
        emitUnauthorized();
      }
      return Promise.reject(error);
    }
  );

  return client;
}
