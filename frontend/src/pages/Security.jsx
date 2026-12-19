import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  ModalDialog,
  ConfirmDialog,
  StatusPill,
  MetricTile,
  TabPanel,
  WorkflowExplainer,
} from '../components/ui';
import {
  ShieldCheck,
  KeyRound,
  FileCheck2,
  AlertTriangle,
  Lock,
  Eye,
  Trash2,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Copy,
  Check,
} from 'lucide-react';

export const Security = () => {
  const [activeTab, setActiveTab] = useState('secrets');

  const [secrets, setSecrets] = useState([]);
  const [envFilter, setEnvFilter] = useState('production');
  const [showAddSecretModal, setShowAddSecretModal] = useState(false);
  const [newSecretData, setNewSecretData] = useState({
    name: '',
    key: '',
    value: '',
    environment: 'production',
    description: '',
    provider: 'local',
  });
  const [revealedSecret, setRevealedSecret] = useState(null);
  const [secretToReveal, setSecretToReveal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [showImportEnvModal, setShowImportEnvModal] = useState(false);
  const [importEnvData, setImportEnvData] = useState({
    raw_env: '',
    environment: 'production',
    provider: 'local',
    overwrite: false,
  });
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [exportedEnvData, setExportedEnvData] = useState(null);
  const [envCopyDone, setEnvCopyDone] = useState(false);

  const [scans, setScans] = useState([]);
  const [targetImage, setTargetImage] = useState('opspilot-backend:latest');
  const [selectedScan, setSelectedScan] = useState(null);

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditSearch, setAuditSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchSecrets = async () => {
    try {
      const res = await api.get(`/security/secrets?environment=${envFilter}`);
      setSecrets(res.data);
    } catch (err) {
      console.error('Failed to load secrets:', err);
    }
  };

  const fetchScans = async () => {
    try {
      const res = await api.get('/security/scans');
      setScans(res.data);
      if (res.data.length > 0 && !selectedScan) {
        setSelectedScan(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load scans:', err);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await api.get('/security/audit-logs?limit=50');
      setAuditLogs(res.data);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([fetchSecrets(), fetchScans(), fetchAuditLogs()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, [envFilter]);

  const handleCreateSecret = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post('/security/secrets', newSecretData);
      setShowAddSecretModal(false);
      setNewSecretData({
        name: '',
        key: '',
        value: '',
        environment: 'production',
        description: '',
        provider: 'local',
      });
      setSuccessMsg(`Secret '${res.data.key}' encrypted and stored.`);
      fetchSecrets();
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save secret.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReveal = async () => {
    if (!secretToReveal) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post(`/security/secrets/${secretToReveal.id}/reveal`);
      setRevealedSecret(res.data);
      setSecretToReveal(null);
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to decrypt secret.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setActionLoading(true);
      await api.delete(`/security/secrets/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchSecrets();
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete secret.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyKey = async (secretKey, secretId) => {
    try {
      await navigator.clipboard?.writeText(secretKey);
      setCopiedId(secretId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === secretId ? null : prev));
      }, 1500);
    } catch {
      setErrorMsg('Clipboard write was blocked by the browser.');
    }
  };

  const handleBulkImportEnv = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post('/security/secrets/import-env', importEnvData);
      setShowImportEnvModal(false);
      setImportEnvData({
        raw_env: '',
        environment: importEnvData.environment,
        provider: 'local',
        overwrite: false,
      });
      setSuccessMsg(
        `Bulk .env import complete for ${res.data.environment}: ${res.data.created_count} created, ${res.data.updated_count} updated, ${res.data.skipped_count} skipped.`
      );
      if (res.data.environment !== envFilter) {
        setEnvFilter(res.data.environment);
      } else {
        fetchSecrets();
      }
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Bulk .env import failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmExportEnv = async () => {
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post(
        `/security/secrets/export-env?environment=${encodeURIComponent(envFilter)}`
      );
      setExportedEnvData(res.data);
      setShowExportConfirm(false);
      setEnvCopyDone(false);
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to export environment secrets.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyExportedEnv = async () => {
    if (!exportedEnvData?.content) return;
    try {
      await navigator.clipboard?.writeText(exportedEnvData.content);
      setEnvCopyDone(true);
      setTimeout(() => setEnvCopyDone(false), 1800);
    } catch {
      setErrorMsg('Clipboard write was blocked by the browser.');
    }
  };

  const handleDownloadExportedEnv = () => {
    if (!exportedEnvData?.content) return;
    const blob = new Blob([exportedEnvData.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `.env.${exportedEnvData.environment}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleTriggerScan = async (image) => {
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post('/security/scans', { image_name: image || targetImage });
      setSelectedScan(res.data);
      setScans((prev) => [res.data, ...prev]);
      setSuccessMsg(`Scan finished for ${res.data.image_name} (${res.data.scan_source}).`);
      fetchAuditLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Scan execution failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const filteredAudits = auditLogs.filter((a) => {
    if (!auditSearch) return true;
    const s = auditSearch.toLowerCase();
    return (
      a.action.toLowerCase().includes(s) ||
      (a.username && a.username.toLowerCase().includes(s)) ||
      (a.details && a.details.toLowerCase().includes(s))
    );
  });

  const tabs = [
    { id: 'secrets', label: 'Secrets Vault', icon: KeyRound, badge: secrets.length },
    { id: 'scans', label: 'Trivy Vulnerability Scans', icon: ShieldCheck, badge: scans.length },
    { id: 'audit', label: 'Compliance Audit Log', icon: FileCheck2, badge: filteredAudits.length },
  ];

  const sevStyle = {
    CRITICAL: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    HIGH: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    MEDIUM: 'bg-amber-500/10 text-amber-200 border-amber-500/25',
    LOW: 'bg-[#00F0FF]/10 text-[#00F0FF] border-[#00F0FF]/30',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Security &amp; Governance
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Authenticated enc:v1 secret vault, Trivy CVE image scanning, and scoped compliance logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span>Refresh</span>
          </button>
          {activeTab === 'secrets' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setImportEnvData((prev) => ({ ...prev, environment: envFilter }));
                  setShowImportEnvModal(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 hover:border-[#00F0FF]/45 text-[#E2E8F0] hover:text-white transition-colors text-xs font-medium"
              >
                <span>Import .env</span>
              </button>
              <button
                type="button"
                onClick={() => setShowExportConfirm(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 hover:border-white/25 text-[#E2E8F0] hover:text-white transition-colors text-xs font-medium"
              >
                <span>Export .env</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddSecretModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs transition-all duration-150 active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Secret</span>
              </button>
            </>
          )}
        </div>
      </div>

      <WorkflowExplainer
        title="How Vault encryption, Trivy scan source reporting, and AuditLog work"
        summary="Secrets are encrypted with an authenticated per-secret nonce (enc:v1 HMAC-SHA256 CTR + tag) and masked in list responses. Plaintext reveal requires writer permissions and emits an immutable SECRET_REVEALED audit log. Vulnerability scans explicitly show whether results came from the local 'trivy_cli' binary or offline 'advisory_fallback'."
        steps={['Encrypt Secret (enc:v1)', 'Mask in List API', 'Audited Reveal Event', 'Trivy / Advisory Scan']}
      />

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="flex-1">{successMsg}</div>
          <button type="button" onClick={() => setSuccessMsg(null)} aria-label="Dismiss notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <TabPanel tabs={tabs} activeTab={activeTab} onChange={setActiveTab}>
        {activeTab === 'secrets' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#8B95A7] font-mono">Environment:</span>
                {['production', 'staging', 'development'].map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => setEnvFilter(env)}
                    className={`px-3 py-1 rounded-md text-xs font-medium uppercase transition-colors border ${
                      envFilter === env
                        ? 'bg-white text-[#050507] border-white font-semibold'
                        : 'bg-[#14161F] text-[#8B95A7] hover:text-white border-white/10'
                    }`}
                  >
                    {env}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#8B95A7] font-mono">
                Plaintext values never appear in general list responses
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F]/70 flex items-center justify-between text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <span>Managed Secret Variables ({secrets.length})</span>
                <span>Actions</span>
              </div>
              <div className="divide-y divide-white/[0.07]">
                {secrets.map((sec) => (
                  <div
                    key={sec.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-[#00F0FF]" />
                        <h4 className="font-display font-semibold text-sm text-white">{sec.name}</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[#14161F] text-[#B4BDC9] border border-white/10">
                          {sec.provider === 'aws_secrets_manager' ? 'AWS Secrets Manager' : 'Local Vault'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
                        <span className="text-[#00F0FF] font-semibold">{sec.key}</span>
                        <span className="text-[#8B95A7]">=</span>
                        <span className="bg-[#050507] px-2 py-0.5 rounded border border-white/10 text-[#E2E8F0]">
                          {sec.masked_value}
                        </span>
                      </div>
                      {sec.description && (
                        <p className="text-xs text-[#8B95A7]">{sec.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyKey(sec.key, sec.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] hover:text-white border border-white/10 text-xs font-medium transition-colors"
                        title="Copy key name"
                      >
                        {copiedId === sec.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === sec.id ? 'Copied' : 'Key'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSecretToReveal(sec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-white border border-white/10 text-xs font-medium transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#00F0FF]" />
                        <span>Reveal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sec)}
                        aria-label={`Delete secret ${sec.key}`}
                        className="p-1.5 rounded-lg text-[#8B95A7] hover:text-rose-400 transition-colors"
                        title="Delete Secret"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {secrets.length === 0 && !loading && (
                  <div className="p-8 text-center text-[#8B95A7] text-xs">
                    No secrets stored in {envFilter} environment.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'scans' && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <div>
                <label
                  htmlFor="scan-image-input"
                  className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
                >
                  Scan Container Image
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    id="scan-image-input"
                    type="text"
                    value={targetImage}
                    onChange={(e) => setTargetImage(e.target.value)}
                    placeholder="e.g. opspilot-backend:latest"
                    className="flex-1 px-3.5 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
                  />
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleTriggerScan(targetImage)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{actionLoading ? 'Analyzing...' : 'Execute Trivy Scan'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08] text-xs text-[#8B95A7]">
                <span>Quick targets:</span>
                {['opspilot-backend:latest', 'postgres:16-alpine', 'redis:7-alpine', 'nginx:alpine'].map(
                  (img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => {
                        setTargetImage(img);
                        handleTriggerScan(img);
                      }}
                      className="px-2.5 py-1 rounded bg-[#14161F] border border-white/10 text-[#B4BDC9] hover:text-white font-mono text-[11px] transition-colors"
                    >
                      {img}
                    </button>
                  )
                )}
              </div>
            </div>

            {selectedScan ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MetricTile
                    label="Critical CVEs"
                    value={selectedScan.critical_count}
                    icon={AlertCircle}
                    toneClass="text-rose-400"
                  />
                  <MetricTile
                    label="High CVEs"
                    value={selectedScan.high_count}
                    icon={AlertTriangle}
                    toneClass="text-amber-400"
                  />
                  <MetricTile
                    label="Medium CVEs"
                    value={selectedScan.medium_count}
                    icon={AlertTriangle}
                    toneClass="text-[#00F0FF]"
                  />
                  <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex flex-col justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7]">
                      Engine &amp; Grade
                    </span>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span
                        className={`text-lg font-display font-bold font-mono ${
                          selectedScan.critical_count > 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {selectedScan.critical_count > 0 ? 'GRADE F' : 'GRADE A'}
                      </span>
                      <StatusPill
                        status={selectedScan.scan_source === 'trivy_cli' ? 'online' : 'warning'}
                        label={selectedScan.scan_source || 'trivy_cli'}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F]/70 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B95A7]">
                    <span>
                      Findings in <span className="text-white font-mono">{selectedScan.image_name}</span>{' '}
                      ({selectedScan.findings.length})
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(selectedScan.scanned_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.07]">
                    {selectedScan.findings.map((vuln, idx) => (
                      <div key={idx} className="p-4 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                                sevStyle[vuln.severity] || sevStyle.LOW
                              }`}
                            >
                              {vuln.severity}
                            </span>
                            <span className="font-mono font-semibold text-xs text-white">
                              {vuln.vulnerability_id}
                            </span>
                            <span className="text-xs text-[#8B95A7] font-mono">
                              pkg: <strong className="text-white">{vuln.pkg_name}</strong>
                            </span>
                          </div>

                          <div className="text-xs font-mono text-[#8B95A7] tabular-nums">
                            <span>Installed: {vuln.installed_version}</span>
                            {vuln.fixed_version && (
                              <span className="ml-3 text-emerald-400">
                                Fix: {vuln.fixed_version}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-xs font-medium text-[#E2E8F0]">{vuln.title}</p>
                        {vuln.description && (
                          <p className="text-[11px] text-[#8B95A7] line-clamp-2">{vuln.description}</p>
                        )}
                      </div>
                    ))}

                    {selectedScan.findings.length === 0 && (
                      <div className="p-8 text-center text-emerald-400 text-xs">
                        Zero vulnerabilities reported for this image.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center rounded-2xl bg-[#0C0D12] border border-white/[0.09] text-[#8B95A7] text-xs">
                No scans executed yet. Target an image above to run vulnerability analysis.
              </div>
            )}
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  role: 'viewer',
                  scope: 'Read-Only',
                  tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
                  rules: 'Masked secret metadata, personal scans, personal audit events. Blocked from write, reveal, and .env import/export.',
                },
                {
                  role: 'developer / devops',
                  scope: 'Owner-Scoped Mutator',
                  tone: 'text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/10',
                  rules: 'Manage owned projects, enc:v1 secrets, bulk .env import/export, Terraform workspaces, and container actions.',
                },
                {
                  role: 'admin',
                  scope: 'Full Mutator & Governance',
                  tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
                  rules: 'Cross-tenant governance, full compliance AuditLog stream, cluster & alert rule enforcement.',
                },
              ].map((item) => (
                <div
                  key={item.role}
                  className="p-3.5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#14161F] border border-white/10 text-[10px] font-mono uppercase text-white">
                      {item.role}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono uppercase ${item.tone}`}
                    >
                      {item.scope}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B95A7] leading-relaxed">{item.rules}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
              <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter audit trail by actor, action, or details..."
                  className="w-full pl-9 pr-3 py-1.5 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>
              <span className="text-[11px] text-[#8B95A7] font-mono">
                Scoped to operator permissions
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F]/70 flex items-center justify-between text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <span>Events ({filteredAudits.length})</span>
                <span>Timestamp &amp; Origin IP</span>
              </div>
              <div className="divide-y divide-white/[0.07] font-mono text-xs">
                {filteredAudits.map((a) => (
                  <div
                    key={a.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#14161F] text-white border border-white/[0.12] text-[10px] font-medium">
                          {a.action}
                        </span>
                        <span className="text-white font-sans font-medium">
                          {a.username || 'system'}
                        </span>
                        <span className="text-[#8B95A7]">· {a.resource_type}</span>
                      </div>
                      <p className="text-[11px] text-[#B4BDC9] font-sans mt-0.5">{a.details}</p>
                    </div>

                    <div className="text-right text-[#8B95A7] text-[11px] tabular-nums">
                      <p>{new Date(a.created_at).toLocaleString()}</p>
                      <p className="text-[10px] text-[#8B95A7]/80">{a.ip_address || 'local'}</p>
                    </div>
                  </div>
                ))}

                {filteredAudits.length === 0 && (
                  <div className="p-8 text-center text-[#8B95A7] text-xs font-sans">
                    No audit log entries match your filter.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </TabPanel>

      <ModalDialog
        open={showAddSecretModal}
        onClose={() => setShowAddSecretModal(false)}
        title="Store Secret in Vault"
        description="Values are encrypted using authenticated enc:v1 encryption before persistence."
      >
        <form onSubmit={handleCreateSecret} className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Secret Label
            </label>
            <input
              type="text"
              required
              value={newSecretData.name}
              onChange={(e) => setNewSecretData({ ...newSecretData, name: e.target.value })}
              placeholder="e.g. Stripe Production Key"
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Key Name
              </label>
              <input
                type="text"
                required
                value={newSecretData.key}
                onChange={(e) =>
                  setNewSecretData({
                    ...newSecretData,
                    key: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
                  })
                }
                placeholder="STRIPE_API_KEY"
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Environment
              </label>
              <select
                value={newSecretData.environment}
                onChange={(e) => setNewSecretData({ ...newSecretData, environment: e.target.value })}
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Secret Value
            </label>
            <input
              type="password"
              required
              value={newSecretData.value}
              onChange={(e) => setNewSecretData({ ...newSecretData, value: e.target.value })}
              placeholder="Paste sensitive token or password"
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Storage Provider
            </label>
            <select
              value={newSecretData.provider}
              onChange={(e) => setNewSecretData({ ...newSecretData, provider: e.target.value })}
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
            >
              <option value="local">Local Authenticated Vault (enc:v1)</option>
              <option value="aws_secrets_manager">AWS Secrets Manager</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={newSecretData.description}
              onChange={(e) => setNewSecretData({ ...newSecretData, description: e.target.value })}
              placeholder="Purpose of this credential"
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowAddSecretModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#B4BDC9] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs disabled:opacity-50"
            >
              {actionLoading ? 'Encrypting...' : 'Store Secret'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(secretToReveal)}
        onCancel={() => setSecretToReveal(null)}
        onConfirm={handleConfirmReveal}
        busy={actionLoading}
        tone="warning"
        title="Audit Warning: Reveal Plaintext Secret"
        message={
          secretToReveal
            ? `Decrypt and reveal '${secretToReveal.key}'? This access event will be permanently recorded in the compliance AuditLog.`
            : ''
        }
        confirmLabel="Confirm & Reveal"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        busy={actionLoading}
        title="Delete Secret"
        message={
          deleteTarget
            ? `Permanently delete secret key '${deleteTarget.key}' from ${deleteTarget.environment}?`
            : ''
        }
        confirmLabel="Delete Secret"
      />

      <ModalDialog
        open={Boolean(revealedSecret)}
        onClose={() => setRevealedSecret(null)}
        title="Decrypted Secret Value"
        description={
          revealedSecret
            ? `Audit recorded by ${revealedSecret.revealed_by} at ${new Date(
                revealedSecret.revealed_at
              ).toLocaleTimeString()}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {revealedSecret && (
          <div className="space-y-4">
            <div>
              <div className="text-[11px] font-mono text-[#8B95A7] mb-1">{revealedSecret.key}</div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#050507] border border-white/10">
                <input
                  type="text"
                  readOnly
                  value={revealedSecret.plaintext_value}
                  aria-label="Plaintext secret value"
                  className="flex-1 bg-transparent text-xs font-mono text-emerald-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(revealedSecret.plaintext_value, 'revealed')}
                  aria-label="Copy secret"
                  className="p-1.5 rounded hover:bg-[#14161F] text-[#8B95A7] hover:text-white transition-colors"
                >
                  {copiedId === 'revealed' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRevealedSecret(null)}
              className="w-full py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs"
            >
              Done &amp; Close
            </button>
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={showImportEnvModal}
        onClose={() => setShowImportEnvModal(false)}
        title="Bulk Import .env Secrets"
        description="Parse raw KEY=VALUE dotenv lines and encrypt them atomically into the environment vault."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleBulkImportEnv} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Target Environment
              </label>
              <select
                value={importEnvData.environment}
                onChange={(e) =>
                  setImportEnvData({ ...importEnvData, environment: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Storage Provider
              </label>
              <select
                value={importEnvData.provider}
                onChange={(e) =>
                  setImportEnvData({ ...importEnvData, provider: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="local">Local Authenticated Vault (enc:v1)</option>
                <option value="aws_secrets_manager">AWS Secrets Manager</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Raw .env Payload
            </label>
            <textarea
              required
              rows={7}
              value={importEnvData.raw_env}
              onChange={(e) => setImportEnvData({ ...importEnvData, raw_env: e.target.value })}
              placeholder={`# Paste dotenv key-value pairs\nDATABASE_URL=postgresql://user:pass@db:5432/app\nREDIS_URL=redis://cache:6379/0\nJWT_SECRET="replace-with-strong-secret"`}
              className="w-full px-3 py-2.5 bg-[#050507] border border-white/15 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#E2E8F0] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={importEnvData.overwrite}
              onChange={(e) =>
                setImportEnvData({ ...importEnvData, overwrite: e.target.checked })
              }
              className="rounded border-white/20 bg-[#14161F] accent-[#00F0FF]"
            />
            <span>Overwrite existing owned keys in {importEnvData.environment}</span>
          </label>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowImportEnvModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#B4BDC9] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#E2E8F0] text-[#050507] font-semibold text-xs disabled:opacity-50"
            >
              {actionLoading ? 'Encrypting Batch...' : 'Import & Encrypt'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={showExportConfirm}
        onCancel={() => setShowExportConfirm(false)}
        onConfirm={handleConfirmExportEnv}
        busy={actionLoading}
        tone="warning"
        title={`Export .env.${envFilter} Plaintext Bundle`}
        message={`Exporting ${envFilter} secrets decrypts all accessible credentials in this scope and permanently logs a SECRET_ENV_EXPORTED audit event. Continue?`}
        confirmLabel="Confirm & Export"
      />

      <ModalDialog
        open={Boolean(exportedEnvData)}
        onClose={() => setExportedEnvData(null)}
        title={
          exportedEnvData
            ? `Exported .env.${exportedEnvData.environment} (${exportedEnvData.exported_count} keys)`
            : 'Exported Environment'
        }
        description={
          exportedEnvData
            ? `Audited export by ${exportedEnvData.exported_by} at ${new Date(
                exportedEnvData.exported_at
              ).toLocaleTimeString()}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {exportedEnvData && (
          <div className="space-y-4">
            <pre className="p-3.5 rounded-lg bg-[#050507] border border-white/10 text-xs font-mono text-emerald-300 overflow-x-auto overscroll-contain max-h-72 leading-relaxed tabular-nums">
              {exportedEnvData.content || '# No secrets found in this environment scope'}
            </pre>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleCopyExportedEnv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-xs font-medium text-white"
              >
                {envCopyDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{envCopyDone ? 'Copied .env' : 'Copy to Clipboard'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadExportedEnv}
                className="px-3.5 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-xs font-medium text-white"
              >
                Download .env.{exportedEnvData.environment}
              </button>
              <button
                type="button"
                onClick={() => setExportedEnvData(null)}
                className="px-4 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#E2E8F0] text-[#050507] font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
