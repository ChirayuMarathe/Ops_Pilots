import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, {
  checkBackendReachability,
  clearStoredSession,
  getTransportMode,
  onUnauthorized,
  resetSandboxState,
  setTransportMode,
} from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('opspilot_token'));
  const [mode, setMode] = useState(() => getTransportMode());
  const [backendHealth, setBackendHealth] = useState({ status: 'checking', reachable: null, message: '' });
  const [loading, setLoading] = useState(true);

  const refreshBackendHealth = useCallback(async () => {
    setBackendHealth((prev) => ({ ...prev, status: 'checking' }));
    const result = await checkBackendReachability();
    setBackendHealth(result);
    return result;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setTransportMode('live');
    setMode('live');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    return onUnauthorized(() => {
      if (getTransportMode() !== 'sandbox') {
        setToken(null);
        setUser(null);
      }
    });
  }, []);

  useEffect(() => {
    // Health checks only run on explicit auth screens (/login, /register) or via refreshBackendHealth()
    // so public Landing loads and in-browser Sandbox sessions stay zero-network without backend servers.
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
          localStorage.setItem('opspilot_user', JSON.stringify(res.data));
        } catch (err) {
          console.error('Failed to load authenticated user profile:', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, [token, logout]);

  const login = async (username_or_email, password) => {
    setTransportMode('live');
    setMode('live');
    const res = await api.post('/auth/login', { username_or_email, password });
    const accessToken = res.data.access_token;
    localStorage.setItem('opspilot_token', accessToken);
    setToken(accessToken);

    const userProfile = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    setUser(userProfile.data);
    localStorage.setItem('opspilot_user', JSON.stringify(userProfile.data));
    return userProfile.data;
  };

  const register = async (email, username, password, fullName) => {
    setTransportMode('live');
    setMode('live');
    const res = await api.post('/auth/register', {
      email,
      username,
      password,
      full_name: fullName,
    });
    return res.data;
  };

  const enterSandboxDemo = async () => {
    setTransportMode('sandbox');
    setMode('sandbox');
    resetSandboxState();
    localStorage.setItem('opspilot_token', 'sandbox-demo-jwt-token');
    setToken('sandbox-demo-jwt-token');

    const res = await api.get('/auth/me');
    setUser(res.data);
    localStorage.setItem('opspilot_user', JSON.stringify(res.data));
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        mode,
        backendHealth,
        refreshBackendHealth,
        loading,
        login,
        register,
        enterSandboxDemo,
        logout,
        isAuthenticated: !!user,
        isSandbox: mode === 'sandbox',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
