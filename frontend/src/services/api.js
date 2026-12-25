import { handleSandboxRequest, resetSandboxState } from './sandboxAdapter';
import {
  checkBackendReachability,
  clearStoredSession,
  createLiveHttpClient,
  describeTransportError,
  getTransportMode,
  isBackendConfigured,
  onUnauthorized,
  resolveApiBaseUrl,
  resolveWebhookUrl,
  setTransportMode,
} from './transport';

const liveClient = createLiveHttpClient();

function dispatch(method, url, data, config) {
  if (getTransportMode() === 'sandbox') {
    return handleSandboxRequest(method, url, data);
  }
  return liveClient.request({ method, url, data, ...config });
}

const api = {
  get: (url, config) => dispatch('GET', url, undefined, config),
  post: (url, data, config) => dispatch('POST', url, data, config),
  put: (url, data, config) => dispatch('PUT', url, data, config),
  patch: (url, data, config) => dispatch('PATCH', url, data, config),
  delete: (url, config) => dispatch('DELETE', url, undefined, config),
  request: (config) => dispatch(config?.method || 'GET', config?.url || '/', config?.data, config),
};

export {
  checkBackendReachability,
  clearStoredSession,
  describeTransportError,
  getTransportMode,
  isBackendConfigured,
  onUnauthorized,
  resetSandboxState,
  resolveApiBaseUrl,
  resolveWebhookUrl,
  setTransportMode,
};

export default api;
