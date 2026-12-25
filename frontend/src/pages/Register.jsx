import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { describeTransportError } from '../services/api';
import { Terminal, ArrowRight, AlertCircle, CheckCircle, WifiOff, Play } from 'lucide-react';

export const Register = () => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, enterSandboxDemo, backendHealth, refreshBackendHealth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    refreshBackendHealth();
  }, [refreshBackendHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (backendHealth?.status === 'unconfigured') {
      setError(
        'No remote backend is connected on this Vercel preview (VITE_API_URL is unset). Explore the Interactive Sandbox Demo above or self-host FastAPI via docker compose.'
      );
      return;
    }

    setLoading(true);

    try {
      await register(email, username, password, fullName);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(describeTransportError(err, 'Registration failed. Please check inputs.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050507] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex w-11 h-11 rounded-lg bg-white text-[#050507] items-center justify-center mb-4 hover:bg-[#B4BDC9] transition-colors duration-150"
          >
            <Terminal className="w-5 h-5 stroke-[2.25]" />
          </Link>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Create OpsPilot Account
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1.5 font-mono">
            Self-Hosted Internal Developer Platform &amp; Telemetry
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
          {(backendHealth?.status === 'unconfigured' || backendHealth?.status === 'unreachable') && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-2.5">
              <div className="flex items-start gap-2">
                <WifiOff className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-amber-300">Backend API Offline / Unlinked</div>
                  <p className="text-[11px] text-amber-200/80 mt-0.5 leading-relaxed">
                    {backendHealth.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await enterSandboxDemo();
                  navigate('/console');
                }}
                className="w-full py-2 px-3 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/[0.14] text-white font-medium transition-colors text-[11px] flex items-center justify-center gap-1.5"
              >
                <Play className="w-3 h-3" />
                <span>Explore Interactive Sandbox Demo Instead</span>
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

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>Account created. Redirecting to sign in...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-fullname"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Full Name
              </label>
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Platform Engineer"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@company.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="reg-username"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="devops_lead"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-[11px] font-medium text-[#B4BDC9] uppercase tracking-wider mb-1.5 font-mono"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.12] text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-white hover:bg-[#B4BDC9] font-semibold text-[#050507] transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-2 text-xs disabled:opacity-50"
            >
              <span>{loading ? 'Creating Account...' : 'Register Operator'}</span>
              {!loading && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-center">
            <p className="text-xs text-[#8B95A7]">
              Already registered?{' '}
              <Link to="/login" className="text-white font-medium hover:text-[#00F0FF] hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
