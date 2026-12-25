import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { resolveWebhookUrl } from '../services/api';
import {
  StatusPill,
  MetricTile,
  TabPanel,
  CodeBlock,
  WorkflowExplainer,
  TimeSeriesChart,
} from '../components/ui';
import {
  ArrowLeft,
  FolderGit2,
  PlayCircle,
  Box,
  Layers,
  Binary,
  Flame,
  FileText,
  ExternalLink,
  RefreshCw,
  GitBranch,
  ChevronRight,
  Lock,
  Copy,
  Check,
  Webhook,
} from 'lucide-react';

function normalizeToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function matchesProject(project, candidate) {
  if (!project || !candidate) return false;
  const slugToken = normalizeToken(project.slug);
  const nameToken = normalizeToken(project.name);
  const target = normalizeToken(candidate);
  if (!target) return false;
  return (
    (slugToken && target.includes(slugToken)) ||
    (nameToken && target.includes(nameToken))
  );
}

export const ProjectDetail = () => {
  const { slug } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [project, setProject] = useState(null);
  const [pipelines, setPipelines] = useState([]);
  const [pipelineRuns, setPipelineRuns] = useState([]);
  const [containers, setContainers] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [pods, setPods] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [logsResult, setLogsResult] = useState(null);
  const [monitoringOverview, setMonitoringOverview] = useState(null);
  const [rangeSeries, setRangeSeries] = useState([]);
  const [rangeWindow, setRangeWindow] = useState('1h');
  const [selectedEnv, setSelectedEnv] = useState('production');
  const [envSecrets, setEnvSecrets] = useState([]);
  const [webhookCopied, setWebhookCopied] = useState(false);

  const loadRangeSeries = async (windowId = rangeWindow) => {
    const windowMap = {
      '15m': { seconds: 900, step: '15s' },
      '1h': { seconds: 3600, step: '60s' },
      '6h': { seconds: 21600, step: '300s' },
      '24h': { seconds: 86400, step: '900s' },
    };
    const cfg = windowMap[windowId] || windowMap['1h'];
    const endSec = Math.floor(Date.now() / 1000);
    try {
      const res = await api.post('/monitoring/query_range', {
        query: 'rate(http_requests_total[5m])',
        start: endSec - cfg.seconds,
        end: endSec,
        step: cfg.step,
      });
      setRangeSeries(res.data?.series || []);
    } catch {
      setRangeSeries([]);
    }
  };

  const loadTrace = async (targetEnv = selectedEnv) => {
    try {
      setRefreshing(true);
      const projRes = await api.get('/projects');
      const allProjects = projRes.data || [];
      const found = allProjects.find(
        (p) => p.slug === slug || p.id === slug
      );
      setProject(found || null);

      if (!found) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const [
        pipeRes,
        contRes,
        depRes,
        podRes,
        tfRes,
        incRes,
        monRes,
        logRes,
        secRes,
      ] = await Promise.all([
        api.get('/pipelines').catch(() => ({ data: [] })),
        api.get('/docker/containers').catch(() => ({ data: [] })),
        api.get('/kubernetes/deployments?namespace=all').catch(() => ({ data: [] })),
        api.get('/kubernetes/pods?namespace=all').catch(() => ({ data: [] })),
        api.get('/terraform/workspaces').catch(() => ({ data: [] })),
        api.get('/incidents').catch(() => ({ data: [] })),
        api.get('/monitoring/overview').catch(() => ({ data: null })),
        api.get(`/logs/query?query=${encodeURIComponent(`{service=~"${found.slug}.*"}`)}&limit=25`).catch(() => ({ data: null })),
        api.get(`/security/secrets?environment=${encodeURIComponent(targetEnv)}`).catch(() => ({ data: [] })),
      ]);
      await loadRangeSeries(rangeWindow);

      const projectPipes = (pipeRes.data || []).filter((p) => p.project_id === found.id);
      setPipelines(projectPipes);

      if (projectPipes.length > 0) {
        const runsResponses = await Promise.all(
          projectPipes.slice(0, 3).map((p) =>
            api.get(`/pipelines/${p.id}/runs`).catch(() => ({ data: [] }))
          )
        );
        const mergedRuns = runsResponses.flatMap((r) => r.data || []);
        setPipelineRuns(mergedRuns);
      } else {
        setPipelineRuns([]);
      }

      setContainers(contRes.data || []);
      setDeployments(depRes.data || []);
      setPods(podRes.data || []);
      setWorkspaces(tfRes.data || []);
      setIncidents(incRes.data || []);
      setMonitoringOverview(monRes.data || null);
      setLogsResult(logRes.data || null);
      setEnvSecrets(secRes.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleEnvScopeChange = async (env) => {
    setSelectedEnv(env);
    try {
      const secRes = await api.get(`/security/secrets?environment=${encodeURIComponent(env)}`);
      setEnvSecrets(secRes.data || []);
    } catch {
      setEnvSecrets([]);
    }
  };

  const webhookEndpoint = resolveWebhookUrl();

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard?.writeText(webhookEndpoint);
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  useEffect(() => {
    loadTrace();
  }, [slug]);

  const correlated = useMemo(() => {
    if (!project) {
      return {
        containers: [],
        deployments: [],
        pods: [],
        workspaces: [],
        incidents: [],
      };
    }
    return {
      containers: containers.filter(
        (c) => matchesProject(project, c.name) || matchesProject(project, c.image)
      ),
      deployments: deployments.filter(
        (d) =>
          matchesProject(project, d.name) ||
          (d.images || []).some((img) => matchesProject(project, img))
      ),
      pods: pods.filter(
        (p) =>
          matchesProject(project, p.name) ||
          (p.images || []).some((img) => matchesProject(project, img))
      ),
      workspaces: workspaces.filter(
        (w) => matchesProject(project, w.slug) || matchesProject(project, w.name)
      ),
      incidents: incidents.filter(
        (i) => matchesProject(project, i.service_name) || matchesProject(project, i.title)
      ),
    };
  }, [project, containers, deployments, pods, workspaces, incidents]);

  if (loading) {
    return (
      <div className="py-20 text-center text-xs font-mono text-[#8B95A7]">
        Tracing cross-layer telemetry for /{slug}...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-xl mx-auto mt-12 p-8 rounded-2xl bg-[#0C0D12] border border-white/10 text-center space-y-4">
        <FolderGit2 className="w-10 h-10 text-[#8B95A7] mx-auto" />
        <h1 className="text-lg font-display font-semibold text-white">
          Project &apos;{slug}&apos; not found
        </h1>
        <p className="text-xs text-[#8B95A7]">
          This repository slug does not match an active project in your current workspace.
        </p>
        <Link
          to="/console/projects"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Projects</span>
        </Link>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Lineage & Summary', icon: FolderGit2 },
    { id: 'pipelines', label: 'CI/CD Runs', icon: PlayCircle, badge: pipelineRuns.length },
    {
      id: 'runtime',
      label: 'Docker & Kubernetes',
      icon: Layers,
      badge: correlated.containers.length + correlated.pods.length,
    },
    {
      id: 'governance',
      label: 'Terraform & Incidents',
      icon: Flame,
      badge: correlated.workspaces.length + correlated.incidents.length,
    },
    {
      id: 'logs',
      label: 'Logs & Metrics',
      icon: FileText,
      badge: logsResult?.logs?.length ?? 0,
    },
    {
      id: 'config',
      label: 'Env & Webhooks',
      icon: Lock,
      badge: envSecrets.length,
    },
  ];

  const logsFormatted = (logsResult?.logs || [])
    .map((l) => `[${l.timestamp}] [${l.severity}] (${l.service}) ${l.message}`)
    .join('\n');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div className="flex items-start gap-3">
          <Link
            to="/console/projects"
            aria-label="Back to projects"
            className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-[#8B95A7] hover:text-white transition-colors mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-display font-bold text-white">{project.name}</h1>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#14161F] border border-white/10 text-[#00F0FF]">
                /{project.slug}
              </span>
              <StatusPill status={project.status} />
            </div>
            <p className="text-xs text-[#8B95A7] mt-1 max-w-2xl">
              {project.description || 'Cross-layer delivery and runtime trace view.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg bg-[#0C0D12] border border-white/10 p-0.5">
            {['production', 'staging', 'development'].map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => handleEnvScopeChange(env)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase transition-colors ${
                  selectedEnv === env
                    ? 'bg-[#FFFFFF] text-[#050507] font-semibold'
                    : 'text-[#8B95A7] hover:text-white'
                }`}
              >
                {env}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadTrace(selectedEnv)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span>Refresh Trace</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How this per-project trace correlates infrastructure layers"
        summary={`OpsPilot filters CI/CD pipelines linked to '${project.name}' by ID and correlates running Docker containers, Kubernetes Deployments/Pods, Terraform stacks, active incidents, and Loki logs matching the '${project.slug}' service identifier.`}
        steps={[
          'Git Repository',
          'Pipeline Execution',
          'Container Image',
          'Kubernetes Pods',
          'Loki / PromQL Telemetry',
        ]}
      />

      {/* Trace KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <MetricTile
          label="Pipelines"
          value={pipelines.length}
          hint={`${pipelineRuns.length} tracked runs`}
          icon={PlayCircle}
          toneClass="text-[#00F0FF]"
        />
        <MetricTile
          label="Docker Containers"
          value={correlated.containers.length}
          hint="Matched by slug/image"
          icon={Box}
          toneClass="text-[#A3E635]"
        />
        <MetricTile
          label="K8s Workloads"
          value={`${correlated.deployments.length} / ${correlated.pods.length}`}
          hint="Deployments / Pods"
          icon={Layers}
          toneClass="text-emerald-400"
        />
        <MetricTile
          label="Terraform Stacks"
          value={correlated.workspaces.length}
          hint="Matched IaC workspaces"
          icon={Binary}
          toneClass="text-[#00F0FF]"
        />
        <MetricTile
          label="Incidents"
          value={correlated.incidents.length}
          hint="Matched service incidents"
          icon={Flame}
          toneClass="text-amber-400"
        />
      </div>

      <TabPanel tabs={tabs} activeTab={activeTab} onChange={setActiveTab}>
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
              <h2 className="text-sm font-display font-semibold text-white">Repository Metadata</h2>
              <dl className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                  <dt className="text-[#8B95A7] font-mono">Default Branch</dt>
                  <dd className="text-white font-mono inline-flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>{project.default_branch}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.07] gap-4">
                  <dt className="text-[#8B95A7] font-mono">Repository</dt>
                  <dd className="text-right truncate">
                    {project.repository_url ? (
                      <a
                        href={project.repository_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00F0FF] hover:underline font-mono inline-flex items-center gap-1"
                      >
                        <span className="truncate">{project.repository_url}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[#8B95A7]">Not configured</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#8B95A7] font-mono">Project ID</dt>
                  <dd className="text-[#B4BDC9] font-mono tabular-nums">{project.id}</dd>
                </div>
              </dl>
            </div>

            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
              <h2 className="text-sm font-display font-semibold text-white">
                Quick Cross-Layer Links
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'Manage CI/CD Pipelines', to: '/console/pipelines' },
                  { label: 'Inspect Docker Containers', to: '/console/infrastructure/containers' },
                  { label: 'Manage Kubernetes Workloads', to: '/console/infrastructure/kubernetes' },
                  { label: 'Open Terraform Workspaces', to: '/console/infrastructure/terraform' },
                  { label: 'Open Incident War Room', to: '/console/incidents' },
                  { label: 'Explore Central Loki Logs', to: '/console/observability/logs' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#14161F] border border-white/10 hover:border-[#00F0FF]/40 text-[#E2E8F0] hover:text-white transition-colors"
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#8B95A7]" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pipelines' && (
          <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold text-white">
                Linked Pipelines &amp; Recent Runs
              </h2>
              <Link to="/console/pipelines" className="text-xs text-[#00F0FF] hover:underline">
                Go to Pipelines
              </Link>
            </div>

            {pipelines.length === 0 ? (
              <p className="text-xs text-[#8B95A7] py-6 text-center">
                No CI/CD pipelines registered for {project.name} yet.
              </p>
            ) : (
              <div className="space-y-3">
                {pipelines.map((pipe) => (
                  <div
                    key={pipe.id}
                    className="p-4 rounded-lg bg-[#14161F] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{pipe.name}</div>
                      <div className="font-mono text-[#8B95A7] mt-0.5">{pipe.workflow_file}</div>
                    </div>
                    <Link
                      to={`/console/pipelines/${pipe.id}/history`}
                      className="px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-[#00F0FF]/35 text-[#00F0FF] hover:bg-[#1C1F2B] transition-colors"
                    >
                      Inspect Stages
                    </Link>
                  </div>
                ))}

                {pipelineRuns.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7]">
                      Latest Runs
                    </div>
                    {pipelineRuns.slice(0, 5).map((run) => (
                      <div
                        key={run.id}
                        className="px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-white font-medium tabular-nums">
                            #{run.run_number}
                          </span>
                          <span className="text-[#B4BDC9] truncate">{run.commit_message}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#8B95A7] tabular-nums">
                            {run.duration_seconds}s
                          </span>
                          <StatusPill status={run.conclusion || run.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'runtime' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <h2 className="text-sm font-display font-semibold text-white">
                Matched Docker Containers
              </h2>
              {correlated.containers.length === 0 ? (
                <p className="text-xs text-[#8B95A7] py-6 text-center">
                  No containers matching &apos;{project.slug}&apos;.
                </p>
              ) : (
                correlated.containers.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-lg bg-[#14161F] border border-white/10 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{c.name}</div>
                      <div className="font-mono text-[11px] text-[#8B95A7] truncate">
                        {c.image_tag || c.image}
                      </div>
                    </div>
                    <StatusPill status={c.status} />
                  </div>
                ))
              )}
            </div>

            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <h2 className="text-sm font-display font-semibold text-white">
                Matched Kubernetes Workloads
              </h2>
              {correlated.deployments.length === 0 && correlated.pods.length === 0 ? (
                <p className="text-xs text-[#8B95A7] py-6 text-center">
                  No Kubernetes Deployments or Pods matching &apos;{project.slug}&apos;.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {correlated.deployments.map((d) => (
                    <div
                      key={`${d.namespace}/${d.name}`}
                      className="p-3.5 rounded-lg bg-[#14161F] border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="text-white font-medium">{d.name}</div>
                        <div className="font-mono text-[11px] text-[#8B95A7] tabular-nums">
                          ns:{d.namespace} · Ready {d.ready_replicas}/{d.replicas}
                        </div>
                      </div>
                      <StatusPill status={d.ready_replicas > 0 ? 'healthy' : 'degraded'} />
                    </div>
                  ))}
                  {correlated.pods.map((p) => (
                    <div
                      key={`${p.namespace}/${p.name}`}
                      className="p-3 rounded-lg bg-[#050507] border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-white truncate">{p.name}</div>
                        <div className="font-mono text-[11px] text-[#8B95A7] tabular-nums">
                          Node: {p.node || 'unscheduled'} · Restarts: {p.restarts}
                        </div>
                      </div>
                      <StatusPill status={p.status || p.phase} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'governance' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <h2 className="text-sm font-display font-semibold text-white">
                Correlated Terraform Stacks
              </h2>
              {correlated.workspaces.length === 0 ? (
                <p className="text-xs text-[#8B95A7] py-6 text-center">
                  No Terraform workspaces matching &apos;{project.slug}&apos;.
                </p>
              ) : (
                correlated.workspaces.map((w) => (
                  <div
                    key={w.id}
                    className="p-3.5 rounded-lg bg-[#14161F] border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{w.name}</span>
                      <StatusPill status={w.status} />
                    </div>
                    <div className="font-mono text-[11px] text-[#8B95A7] tabular-nums">
                      +{w.resources_to_add} add / ~{w.resources_to_change} change / -
                      {w.resources_to_destroy} destroy · Approval:{' '}
                      {w.is_approved ? 'approved' : 'pending'}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <h2 className="text-sm font-display font-semibold text-white">
                Service Incidents
              </h2>
              {correlated.incidents.length === 0 ? (
                <p className="text-xs text-[#8B95A7] py-6 text-center">
                  No incidents matching &apos;{project.slug}&apos;.
                </p>
              ) : (
                correlated.incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3.5 rounded-lg bg-[#14161F] border border-white/10 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white">{inc.title}</span>
                      <StatusPill status={inc.status} />
                    </div>
                    <p className="text-[11px] text-[#8B95A7]">
                      Severity: <span className="font-mono text-white">{inc.severity}</span> ·
                      Root cause: {inc.root_cause || 'Under investigation'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
            {monitoringOverview && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#14161F] border border-white/10">
                  <div className="text-[10px] font-mono uppercase text-[#8B95A7]">Cluster CPU</div>
                  <div className="text-lg font-display font-bold text-white tabular-nums mt-1">
                    {monitoringOverview.cpu_usage_percent}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#14161F] border border-white/10">
                  <div className="text-[10px] font-mono uppercase text-[#8B95A7]">Request Rate</div>
                  <div className="text-lg font-display font-bold text-white tabular-nums mt-1">
                    {monitoringOverview.request_rate_rps} rps
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#14161F] border border-white/10">
                  <div className="text-[10px] font-mono uppercase text-[#8B95A7]">p95 Latency</div>
                  <div className="text-lg font-display font-bold text-white tabular-nums mt-1">
                    {monitoringOverview.p95_latency_ms} ms
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#14161F] border border-white/10">
                  <div className="text-[10px] font-mono uppercase text-[#8B95A7]">Log Source</div>
                  <div className="mt-1">
                    <StatusPill status={logsResult?.source || (logsResult?.is_connected ? 'online' : 'offline')} />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#8B95A7]">
                  Rolling Request Rate ({project.slug})
                </span>
                <div className="inline-flex rounded-lg bg-[#050507] border border-white/10 p-0.5">
                  {['15m', '1h', '6h', '24h'].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setRangeWindow(w);
                        loadRangeSeries(w);
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                        rangeWindow === w
                          ? 'bg-white text-[#050507] font-semibold'
                          : 'text-[#8B95A7] hover:text-white'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <TimeSeriesChart
                series={rangeSeries}
                unit=" rps"
                emptyMessage="Prometheus offline: rolling metric series will populate once Prometheus scrapes the target workload."
              />
            </div>

            {logsFormatted ? (
              <CodeBlock
                code={logsFormatted}
                language={`loki · {service=~"${project.slug}.*"}`}
                maxHeightClass="max-h-80"
              />
            ) : (
              <div className="py-8 text-center text-xs text-[#8B95A7] font-mono">
                No log lines returned from Loki for {project.slug}.
              </div>
            )}
          </div>
        )}

        {activeTab === 'config' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-display font-semibold text-white">
                    Scoped Vault Variables ({selectedEnv})
                  </h2>
                  <p className="text-[11px] text-[#8B95A7] mt-0.5">
                    Masked keys bound to the active deployment scope. Plaintext stays in the vault.
                  </p>
                </div>
                <Link
                  to="/console/security"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#00F0FF] hover:text-white transition-colors"
                >
                  <span>Manage in Security Vault</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-white/[0.07] rounded-lg border border-white/10 bg-[#050507] overflow-hidden">
                {envSecrets.map((sec) => (
                  <div
                    key={sec.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-mono"
                  >
                    <div className="min-w-0">
                      <span className="text-[#00F0FF] font-semibold">{sec.key}</span>
                      <span className="text-[#8B95A7] ml-2 text-[11px] font-sans">
                        ({sec.name})
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#14161F] border border-white/10 text-[#B4BDC9] text-[11px] flex-shrink-0">
                      {sec.masked_value}
                    </span>
                  </div>
                ))}

                {envSecrets.length === 0 && (
                  <div className="px-4 py-6 text-center text-xs text-[#8B95A7]">
                    No masked secrets stored in {selectedEnv} scope. Import or create keys in Security Vault.
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
                    <Webhook className="w-4 h-4 text-[#00F0FF]" />
                    <span>Signed GitHub Webhook Delivery</span>
                  </h2>
                  <p className="text-[11px] text-[#8B95A7] mt-0.5">
                    Configure this receiver in GitHub repository Settings &rarr; Webhooks to auto-trigger pipelines on push.
                  </p>
                </div>
                <Link
                  to="/console/deploy"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#00F0FF] hover:text-white transition-colors"
                >
                  <span>Deploy Workflow</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-[#8B95A7]">
                  Webhook Payload URL
                </span>
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#050507] border border-white/10">
                  <code className="flex-1 text-xs font-mono text-[#E2E8F0] truncate">
                    {webhookEndpoint}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-[11px] font-medium text-white transition-colors"
                  >
                    {webhookCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{webhookCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#14161F] border border-white/10 text-[11px] text-[#B4BDC9] space-y-1">
                <div>
                  <span className="font-mono text-white">Content type:</span>{' '}
                  <span className="font-mono text-[#00F0FF]">application/json</span>
                </div>
                <div>
                  <span className="font-mono text-white">HMAC Header:</span>{' '}
                  <span className="font-mono text-[#00F0FF]">X-Hub-Signature-256</span> verified against{' '}
                  <span className="font-mono">GITHUB_WEBHOOK_SECRET</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </TabPanel>
    </div>
  );
};
