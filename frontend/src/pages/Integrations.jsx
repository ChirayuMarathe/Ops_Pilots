import React, { useState, useEffect } from 'react';
import api, { resolveWebhookUrl } from '../services/api';
import { ConfirmDialog, StatusPill, WorkflowExplainer } from '../components/ui';
import {
  Github,
  AlertCircle,
  Key,
  Shield,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  RefreshCw,
} from 'lucide-react';

export const Integrations = () => {
  const [status, setStatus] = useState(null);
  const [tokenInput, setTokenInput] = useState('');
  const [webhookSecretInput, setWebhookSecretInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await api.get('/github/status');
      setStatus(res.data);
    } catch (err) {
      console.error('Failed to load GitHub integration status:', err);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleConnect = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await api.post('/github/connect', {
        access_token: tokenInput,
        webhook_secret: webhookSecretInput || undefined,
      });
      setStatus(res.data);
      setTokenInput('');
      setWebhookSecretInput('');
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Failed to connect GitHub account. Verify token permissions.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDisconnect = async () => {
    try {
      setDisconnecting(true);
      await api.delete('/github/disconnect');
      setStatus({ is_connected: false, status: 'disconnected' });
      setConfirmDisconnect(false);
    } catch (err) {
      console.error('Failed to disconnect GitHub:', err);
    } finally {
      setDisconnecting(false);
    }
  };

  const webhookUrl = resolveWebhookUrl();

  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-5 border-b border-white/[0.09]">
        <h1 className="text-2xl font-display font-bold tracking-tight text-white">
          Integrations &amp; Developer Providers
        </h1>
        <p className="text-xs text-[#8B95A7] mt-1">
          Configure external access tokens and HMAC-SHA256 signed webhook listeners
        </p>
      </div>

      <WorkflowExplainer
        title="How GitHub webhook verification works in OpsPilot"
        summary="OpsPilot stores your webhook shared secret and enforces mandatory HMAC-SHA256 verification on every POST /api/v1/github/webhooks request (missing or mismatched signatures are rejected with HTTP 401)."
        steps={[
          'Generate PAT (repo + workflow)',
          'Connect Account',
          'Copy Resolved Webhook URL',
          'Configure GitHub Webhook Secret',
        ]}
      />

      <div className="p-6 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#14161F] border border-white/10 flex items-center justify-center text-white flex-shrink-0">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-display font-semibold text-white">
                  GitHub API &amp; Actions
                </h2>
                <StatusPill
                  status={status?.is_connected ? 'connected' : 'offline'}
                  label={status?.is_connected ? 'CONNECTED' : 'DISCONNECTED'}
                />
              </div>
              <p className="text-xs text-[#8B95A7] mt-0.5">
                Enables repository discovery, workflow dispatch, and real-time build synchronization
              </p>
            </div>
          </div>

          {status?.is_connected && (
            <button
              type="button"
              onClick={() => setConfirmDisconnect(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium transition-colors self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          )}
        </div>

        {status?.is_connected ? (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-[#14161F] border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {status.avatar_url && (
                  <img
                    src={status.avatar_url}
                    alt="GitHub avatar"
                    className="w-10 h-10 rounded-full border border-white/15"
                  />
                )}
                <div>
                  <div className="text-sm font-semibold text-white">@{status.login}</div>
                  <div className="text-xs text-[#8B95A7] flex flex-wrap items-center gap-2 mt-0.5">
                    <span>Scopes:</span>
                    <span className="font-mono text-[#00F0FF] bg-[#00F0FF]/10 border border-[#00F0FF]/25 px-1.5 py-0.5 rounded">
                      {status.scopes?.join(', ') || 'repo, workflow'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchStatus}
                aria-label="Refresh GitHub status"
                className="p-2 rounded-lg hover:bg-[#1C1F2B] text-[#8B95A7] hover:text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#00F0FF]" />
                <span>Repository Webhook Endpoint</span>
              </h3>
              <p className="text-xs text-[#8B95A7]">
                In your GitHub repository settings under{' '}
                <span className="text-white">Settings -&gt; Webhooks -&gt; Add webhook</span>, paste
                this resolved endpoint URL:
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={webhookUrl}
                  aria-label="Webhook URL"
                  className="flex-1 px-3.5 py-2 rounded-lg bg-[#050507] border border-white/10 text-xs font-mono text-[#00F0FF] select-all"
                />
                <button
                  type="button"
                  onClick={copyWebhookUrl}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-white text-xs font-medium transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>

              <ul className="text-[11px] text-[#8B95A7] space-y-1 font-mono pt-1">
                <li>Content type: application/json</li>
                <li>Events: Workflow runs + Pushes</li>
                <li>Signature header: X-Hub-Signature-256 (required)</li>
              </ul>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConnect} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="gh-pat"
                className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
              >
                GitHub Personal Access Token (PAT)
              </label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
                <input
                  id="gh-pat"
                  type="password"
                  required
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
                />
              </div>
              <p className="text-[11px] text-[#8B95A7] mt-1.5 flex flex-wrap items-center gap-1">
                <span>Requires scopes:</span>
                <span className="font-mono text-[#00F0FF]">repo</span>
                <span>and</span>
                <span className="font-mono text-[#00F0FF]">workflow</span>.
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo,workflow"
                  target="_blank"
                  rel="noreferrer"
                  className="text-white hover:text-[#00F0FF] underline inline-flex items-center gap-1 ml-1"
                >
                  <span>Generate on GitHub</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </p>
            </div>

            <div>
              <label
                htmlFor="gh-secret"
                className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
              >
                Webhook Secret (Optional)
              </label>
              <input
                id="gh-secret"
                type="text"
                placeholder="Defaults to opspilot-webhook-secret-shared"
                value={webhookSecretInput}
                onChange={(e) => setWebhookSecretInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !tokenInput}
              className="py-2.5 px-5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Connecting...' : 'Connect GitHub Account'}
            </button>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={confirmDisconnect}
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={handleConfirmDisconnect}
        busy={disconnecting}
        title="Disconnect GitHub Integration"
        message="Disconnect this GitHub account? Automatic repository discovery and token-based pipeline dispatches will stop until reconnected."
        confirmLabel="Disconnect"
      />
    </div>
  );
};
