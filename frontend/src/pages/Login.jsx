import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { describeTransportError } from '../services/api';
import { Terminal, ArrowRight, AlertCircle, WifiOff, Play, RefreshCw } from 'lucide-react';

export const Login = () => {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, enterSandboxDemo, backendHealth, refreshBackendHealth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    refreshBackendHealth();
  }, [refreshBackendHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (backendHealth?.status === 'unconfigured') {
      setError(
        'No remote backend is connected on this Vercel preview (VITE_API_URL is unset). Launch Interactive Sandbox Demo below or point VITE_API_URL to a self-hosted FastAPI instance.'
      );
      return;
    }

    setLoading(true);

    try {
      await login(usernameOrEmail, password);
      navigate('/console');
    } catch (err) {
      setError(describeTransportError(err, 'Authentication failed. Please verify your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxDemo = async () => {
    setError('');
    setLoading(true);
    try {
      await enterSandboxDemo();
      navigate('/console');
    } finally {
      setLoading(false);
    }
  };

  const isBackendDown = backendHealth?.status === 'unconfigured' || backendHealth?.status === 'unreachable';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050507] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex w-11 h-11 rounded-lg bg-white text-[#050507] items-center justify-center mb-4 hover:bg-[#B4BDC9] transition-colors duration-150"
          >
            <Terminal className="w-5 h-5 stroke-[2.25]" />
          </Link>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Sign in to OpsPilot
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1.5 font-mono">
            Internal Developer Platform &amp; Observability Console
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
          {isBackendDown && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <WifiOff className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-amber-300">
                      {backendHealth.status === 'unconfigured' ? 'Remote Backend Not Linked' : 'Backend API Unreachable'}
                    </div>
                    <p className="text-[11px] text-amber-200/80 mt-0.5 leading-relaxed">
                      {backendHealth.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={refreshBackendHealth}
                  aria-label="Retry backend connection check"
                  className="p-1.5 rounded hover:bg-amber-500/20 text-amber-300 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleSandboxDemo}
                disabled={loading}
                className="w-full py-2 px-3 rounded-lg bg-white text-[#050507] hover:bg-[#B4BDC9] font-semibold transition-colors text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                <span>Launch Interactive Sandbox Demo Instead</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Username or Email
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="devops_lead or admin@opspilot.io"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono transition-colors duration-150"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono transition-colors duration-150"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-white hover:bg-[#B4BDC9] font-semibold text-[#050507] transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-2 text-xs disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign in to Platform'}</span>
              {!loading && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </form>

          <div className="pt-4 border-t border-white/[0.09] space-y-3">
            <button
              type="button"
              onClick={handleSandboxDemo}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/[0.14] text-white font-medium transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-2 text-xs disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Launch Interactive Sandbox Demo (No Backend Required)</span>
            </button>

            <p className="text-xs text-[#8B95A7] text-center">
              Need an operator account?{' '}
              <Link to="/register" className="text-white font-medium hover:text-[#00F0FF] hover:underline transition-colors">
                Register now
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-[#8B95A7] hover:text-white transition-colors">
            Back to OpsPilot Home
          </Link>
        </div>
      </div>
    </div>
  );
};
