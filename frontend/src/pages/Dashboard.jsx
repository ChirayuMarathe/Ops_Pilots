import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatRelativeTime } from '../config/navigation';
import {
  MetricTile,
  StatusPill,
  WorkflowExplainer,
  HeartbeatStrip,
} from '../components/ui';
import {
  FolderGit2,
  Rocket,
  Activity,
  AlertTriangle,
  Server,
  Plus,
  RefreshCw,
  Clock,
  ShieldCheck,
  ExternalLink,
  Search,
  Box,
  PlayCircle,
  KeyRound,
  BarChart2,
  FileText,
  Binary,
  Flame,
  ArrowUpRight,
} from 'lucide-react';

const PROBE_HISTORY_KEY = 'opspilot_probe_history_v1';

function loadProbeHistory() {
  try {
    const raw = sessionStorage.getItem(PROBE_HISTORY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function normalizeToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function getStatusDotClass(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'active' || s === 'online' || s === 'healthy' || s === 'running') {
    return 'bg-emerald-400';
  }
  if (s === 'degraded' || s === 'warning' || s === 'paused') {
    return 'bg-amber-400';
  }
  if (s === 'failed' || s === 'critical' || s === 'offline') {
    return 'bg-rose-400';
  }
  return 'bg-[#00F0FF]';
}

export const Dashboard = () => {
  const { user, isSandbox } = useAuth();
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState([]);
  const [subsystemsData, setSubsystemsData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [containers, setContainers] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [probeHistory, setProbeHistory] = useState(loadProbeHistory);
  const [autoProbe, setAutoProbe] = useState(false);
  const [selectedSubsystemId, setSelectedSubsystemId] = useState(null);
  const [serviceFilter, setServiceFilter] = useState('');
  const [feedView, setFeedView] = useState('audit');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      const [sumRes, actRes, subRes, projRes, contRes, pipeRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/dashboard/activity?limit=8'),
        api.get('/dashboard/subsystems'),
        api.get('/projects').catch(() => ({ data: [] })),
        api.get('/docker/containers').catch(() => ({ data: [] })),
        api.get('/pipelines').catch(() => ({ data: [] })),
      ]);

      setSummary(sumRes.data);
      setActivity(actRes.data || []);
      setSubsystemsData(subRes.data);
      setProjects(projRes.data || []);
      setContainers(contRes.data || []);
      setPipelines(pipeRes.data || []);

      if (!selectedSubsystemId && subRes.data?.subsystems?.length > 0) {
        const firstAttention =
          subRes.data.subsystems.find((s) => s.status !== 'online') || subRes.data.subsystems[0];
        setSelectedSubsystemId(firstAttention.id);
      }

      const checkedAt = subRes.data?.checked_at || new Date().toISOString();
      setProbeHistory((prev) => {
        const next = { ...prev };
        for (const sub of subRes.data?.subsystems || []) {
          const prevSeries = next[sub.id] || [];
          next[sub.id] = [...prevSeries.slice(-15), { checkedAt, status: sub.status }];
        }
        try {
          sessionStorage.setItem(PROBE_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!autoProbe) return undefined;
    const timer = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(timer);
  }, [autoProbe]);

  const enrichedProjects = useMemo(() => {
    return projects
      .filter((proj) => {
        if (!serviceFilter.trim()) return true;
        const q = serviceFilter.toLowerCase();
        return proj.name.toLowerCase().includes(q) || proj.slug.toLowerCase().includes(q);
      })
      .map((proj) => {
        const slugToken = normalizeToken(proj.slug);
        const nameToken = normalizeToken(proj.name);
        const matchedContainers = containers.filter((c) => {
          const target = normalizeToken(`${c.name} ${c.image}`);
          return (slugToken && target.includes(slugToken)) || (nameToken && target.includes(nameToken));
        });
        const matchedPipelines = pipelines.filter((p) => p.project_id === proj.id);
        return {
          ...proj,
          containerCount: matchedContainers.length,
          runningContainerCount: matchedContainers.filter((c) => c.status === 'running').length,
          pipelineCount: matchedPipelines.length,
        };
      });
  }, [projects, containers, pipelines, serviceFilter]);

  const selectedSubsystem = useMemo(() => {
    const subs = subsystemsData?.subsystems || [];
    return subs.find((s) => s.id === selectedSubsystemId) || subs[0] || null;
  }, [subsystemsData, selectedSubsystemId]);

  const quickShortcuts = [
    {
      label: 'Guided Push-to-Deploy',
      desc: 'Walk through repo webhook, Docker build, K8s rollout, and Loki inspection.',
      to: '/console/deploy',
      icon: Rocket,
    },
    {
      label: 'Secrets & .env Vault',
      desc: 'Import raw dotenv bundles, encrypt enc:v1 keys, and inspect Trivy CVE scans.',
      to: '/console/security',
      icon: KeyRound,
    },
    {
      label: 'PromQL Time-Series',
      desc: 'Query live range metrics across 15m to 24h windows with log drilldown.',
      to: '/console/observability/metrics',
      icon: BarChart2,
    },
    {
      label: 'Central Loki Stream',
      desc: 'Filter indexed container stdout streams by severity and service label.',
      to: '/console/observability/logs',
      icon: FileText,
    },
    {
      label: 'Terraform Plan Gate',
      desc: 'Edit HCL workspaces, preview diffs, and enforce plan approval before apply.',
      to: '/console/infrastructure/terraform',
      icon: Binary,
    },
    {
      label: 'Incident War Room',
      desc: 'Build PromQL alert thresholds and resolve outages with automated MTTR.',
      to: '/console/incidents',
      icon: Flame,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Welcome back, {user?.full_name || user?.username}
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Control-plane readiness, service workloads, and audited platform delivery events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoProbe((prev) => !prev)}
            aria-pressed={autoProbe}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-mono transition-colors ${
              autoProbe
                ? 'bg-[#00F0FF]/10 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#14161F] border-white/10 text-[#8B95A7] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{autoProbe ? 'Auto-Probe 30s: ON' : 'Auto-Probe 30s: OFF'}</span>
          </button>
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors duration-150 text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span>Sync Probes</span>
          </button>
          <Link
            to="/console/deploy"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold transition-all duration-150 active:scale-[0.98] text-xs"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Create Service</span>
          </Link>
        </div>
      </div>

      <WorkflowExplainer
        title="How OpsPilot connects your stack"
        summary={
          isSandbox
            ? 'You are running in browser Sandbox Demo mode. All mutations persist to browser sessionStorage, while offline daemons (Docker, Kubernetes clusters, Prometheus, Loki) report honest sandbox boundaries instead of faking live hosts.'
            : 'Every metric and status on this page is probed concurrently from FastAPI: SQLite/PostgreSQL metadata, the local Docker socket, ~/.kube/config workloads, Prometheus, Loki, and local Terraform/Trivy binaries.'
        }
        steps={[
          'Register Git Repo',
          'Trigger CI/CD Pipeline',
          'Monitor Containers & Pods',
          'Gate Terraform Plans',
          'Correlate Incidents & Logs',
        ]}
        tryItHint="Select any service card below or press Ctrl+K anywhere to jump to a full-stack project trace."
      />

      {subsystemsData && (
        <div
          className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
            subsystemsData.online_count === subsystemsData.total_count
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : subsystemsData.overall_status === 'critical'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <StatusPill status={subsystemsData.overall_status} />
            <span className="font-medium text-white">
              {subsystemsData.online_count === subsystemsData.total_count
                ? 'All Subsystems Operational'
                : `${subsystemsData.online_count} of ${subsystemsData.total_count} Subsystems Online`}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#B4BDC9] tabular-nums">
            Last probed:{' '}
            {new Date(subsystemsData.checked_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </span>
        </div>
      )}

      {/* Razor-Sharp 4-Column Control Ribbon (Landing Grid Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/[0.09] rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-white/[0.09] bg-[#0C0D12]">
        <MetricTile
          flat
          label="Services / Projects"
          value={loading ? '--' : summary?.total_projects ?? projects.length}
          hint="Tracked repositories & apps"
          icon={FolderGit2}
          toneClass="text-[#8B95A7]"
        />
        <MetricTile
          flat
          label="Active Deployments"
          value={loading ? '--' : summary?.active_deployments ?? 0}
          hint={`${summary?.healthy_services ?? 0} healthy runtime services`}
          icon={Rocket}
          toneClass="text-emerald-400"
        />
        <MetricTile
          flat
          label="Runtime Containers"
          value={loading ? '--' : containers.filter((c) => c.status === 'running').length}
          hint={`${containers.length} total detected`}
          icon={Box}
          toneClass="text-[#8B95A7]"
        />
        <MetricTile
          flat
          label="Open Incidents"
          value={loading ? '--' : summary?.recent_incidents ?? 0}
          hint={`${summary?.failed_deployments ?? 0} failed runs`}
          icon={AlertTriangle}
          toneClass="text-amber-400"
        />
      </div>

      {/* Dokploy / Landing Console Preview Style Project Inventory */}
      <section className="rounded-xl bg-[#0C0D12] border border-white/[0.09] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.09] bg-[#14161F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-[#00F0FF]" />
              <span>Project Services &amp; Environments</span>
            </h2>
            <p className="text-[11px] text-[#8B95A7] mt-0.5">
              Inspect pipelines, containers, Terraform state, secrets, and logs per service slug.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2 text-[#8B95A7]" />
              <input
                type="text"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                placeholder="Filter services..."
                aria-label="Filter dashboard services"
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 rounded-lg bg-[#050507] border border-white/[0.12] text-xs font-mono text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
            <Link
              to="/console/projects"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.12] hover:border-white/[0.25] text-xs font-medium text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#8B95A7]" />
              <span>Manage All ({projects.length})</span>
            </Link>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="py-10 text-center text-xs font-mono text-[#8B95A7]">
              Loading service inventory...
            </div>
          ) : enrichedProjects.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-white/[0.14] bg-[#050507] text-center space-y-2">
              <p className="text-xs text-[#8B95A7]">
                {serviceFilter
                  ? `No services match '${serviceFilter}'.`
                  : 'No projects registered yet. Launch Guided Deploy or register a repository to track your stack.'}
              </p>
              <div className="pt-1">
                <Link
                  to="/console/projects"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register First Project</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {enrichedProjects.slice(0, 6).map((proj) => (
                <Link
                  key={proj.id}
                  to={`/console/projects/${proj.slug}`}
                  className="group relative p-4 rounded-xl bg-[#050507] border border-white/[0.09] hover:border-white/[0.25] transition-colors flex flex-col justify-between gap-3"
                >
                  <span
                    className={`absolute top-3.5 right-3.5 w-2 h-2 rounded-full ${getStatusDotClass(
                      proj.status
                    )}`}
                    title={`Status: ${proj.status}`}
                  />

                  <div className="flex items-start justify-between gap-3 pr-4">
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-sm text-white group-hover:text-[#00F0FF] transition-colors truncate">
                        {proj.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#8B95A7] truncate mt-0.5">
                        /{proj.slug} · {proj.default_branch || 'main'}
                      </div>
                    </div>
                    <FolderGit2 className="w-4 h-4 text-[#8B95A7] group-hover:text-white transition-colors flex-shrink-0 mt-0.5" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.07] text-[11px] font-mono text-[#8B95A7]">
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <PlayCircle className="w-3 h-3 text-[#8B95A7]" />
                        {proj.pipelineCount} pipe
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Box className="w-3 h-3 text-emerald-400" />
                        {proj.runningContainerCount}/{proj.containerCount} up
                      </span>
                    </div>
                    <span>Created {formatRelativeTime(proj.created_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Hairline-Framed Monitor Matrix + Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/[0.09] bg-[#14161F] flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-[#00F0FF]" />
              <span>Subsystem Monitors</span>
            </h2>
            {subsystemsData && (
              <span className="font-mono text-[11px] text-[#8B95A7] tabular-nums">
                {subsystemsData.online_count}/{subsystemsData.total_count} online
              </span>
            )}
          </div>

          <div className="p-4 space-y-3 flex-1">
            <div className="divide-y divide-white/[0.07] rounded-lg border border-white/[0.09] bg-[#050507] overflow-hidden">
              {loading && !subsystemsData ? (
                <div className="py-8 text-center text-[#8B95A7] font-mono text-xs">
                  Probing runtime adapters...
                </div>
              ) : (subsystemsData?.subsystems || []).length === 0 ? (
                <div className="py-8 text-center text-[#8B95A7] text-xs">
                  Unable to retrieve subsystem probes.
                </div>
              ) : (
                subsystemsData.subsystems.map((sub) => {
                  const isSelected = selectedSubsystem?.id === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubsystemId(sub.id)}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected ? 'bg-[#14161F]' : 'hover:bg-[#0C0D12]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getStatusDotClass(
                            sub.status
                          )}`}
                        />
                        <span className="text-xs font-medium text-white truncate">{sub.name}</span>
                      </div>
                      <div className="flex items-center gap-2.5 flex-shrink-0">
                        <div className="w-20 sm:w-24">
                          <HeartbeatStrip history={probeHistory[sub.id] || []} slots={12} />
                        </div>
                        <StatusPill status={sub.status} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {selectedSubsystem && (
              <div className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.09] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{selectedSubsystem.name}</span>
                  <span className="font-mono text-[10px] uppercase text-[#8B95A7]">
                    {selectedSubsystem.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#B4BDC9] leading-relaxed">
                  {selectedSubsystem.detail}
                </p>
                {selectedSubsystem.setup_hint && selectedSubsystem.status !== 'online' && (
                  <p className="text-[11px] text-amber-300 font-mono leading-snug pt-0.5">
                    Hint: {selectedSubsystem.setup_hint}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-[#0C0D12] border border-white/[0.09] overflow-hidden flex flex-col justify-between">
          <div className="px-5 py-3 border-b border-white/[0.09] bg-[#14161F] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#00F0FF]" />
              <span>Platform Activity &amp; Workflows</span>
            </h2>
            <div className="inline-flex rounded-lg bg-[#050507] border border-white/[0.09] p-0.5">
              {[
                { id: 'audit', label: 'Audit Stream' },
                { id: 'workflows', label: 'Quick Workflows' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeedView(tab.id)}
                  className={`px-3 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    feedView === tab.id
                      ? 'bg-[#FFFFFF] text-[#050507] font-semibold'
                      : 'text-[#8B95A7] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 flex-1">
            {feedView === 'audit' ? (
              activity.length === 0 ? (
                <div className="py-12 text-center text-[#8B95A7] text-xs">
                  No recent platform events recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08]">
                  {activity.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-medium px-2 py-0.5 rounded bg-[#14161F] text-white border border-white/[0.12]">
                            {item.action}
                          </span>
                          <span className="text-[#E2E8F0]">{item.details}</span>
                        </div>
                        <div className="text-[11px] text-[#8B95A7]">
                          Operator: <span className="text-white font-medium">{item.user_name}</span>{' '}
                          · Resource: <span className="font-mono">{item.resource_type}</span>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#8B95A7] font-mono tabular-nums flex-shrink-0">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quickShortcuts.map((shortcut) => {
                  const Icon = shortcut.icon;
                  return (
                    <Link
                      key={shortcut.to}
                      to={shortcut.to}
                      className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.09] hover:border-white/[0.25] transition-colors flex flex-col justify-between gap-2 group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-[#00F0FF]" />
                          <span className="text-xs font-semibold text-white group-hover:text-[#00F0FF] transition-colors">
                            {shortcut.label}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#8B95A7] group-hover:text-white" />
                      </div>
                      <p className="text-[11px] text-[#8B95A7] leading-relaxed">{shortcut.desc}</p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#050507]/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B95A7]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>All mutating operations enforce RBAC &amp; resource ownership</span>
            </span>
            <Link
              to="/console/security"
              className="text-white hover:text-[#00F0FF] flex items-center gap-1 font-medium transition-colors"
            >
              <span>Inspect Audit &amp; Vault</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
