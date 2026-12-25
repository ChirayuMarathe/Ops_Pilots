import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Terminal,
  GitBranch,
  Box,
  Layers,
  Binary,
  BarChart2,
  Flame,
  ShieldCheck,
  FolderGit2,
  Rocket,
  ArrowRight,
  ArrowUpRight,
  Github,
  Menu,
  X,
  Copy,
  Check,
  Server,
  Lock,
  Database,
  FileText,
  Webhook,
  Activity,
} from 'lucide-react';

const CONSOLE_VIEWS = [
  {
    id: 'projects',
    label: 'Projects & Trace',
    icon: FolderGit2,
    breadcrumb: 'Job_AI / production',
    actionHint: '/console/projects/job-ai',
  },
  {
    id: 'deploy',
    label: 'Guided Deploy',
    icon: Rocket,
    breadcrumb: 'Service Onboarding Flow',
    actionHint: '/console/deploy',
  },
  {
    id: 'pipelines',
    label: 'CI/CD Pipelines',
    icon: GitBranch,
    breadcrumb: 'Run #42 / deploy.yml',
    actionHint: 'POST /api/v1/github/webhooks',
  },
  {
    id: 'kubernetes',
    label: 'Docker & K8s',
    icon: Layers,
    breadcrumb: 'kind-control-plane / production',
    actionHint: 'Working-set RAM + Pod Reasons',
  },
  {
    id: 'terraform',
    label: 'Terraform Gate',
    icon: Binary,
    breadcrumb: 'job-ai-staging / main.tf',
    actionHint: 'HTTP 403 until approved',
  },
  {
    id: 'observability',
    label: 'Telemetry & Vault',
    icon: ShieldCheck,
    breadcrumb: 'Subsystems + PromQL + enc:v1',
    actionHint: 'GET /api/v1/dashboard/subsystems',
  },
];

const WORKBENCH_LAYERS = [
  {
    id: 'git-push',
    label: 'Git Push',
    subtitle: 'Signed Webhook',
    icon: Webhook,
    endpoint: 'POST /api/v1/github/webhooks',
    rule: 'Rejects unsigned requests with HTTP 401 before pipeline lookup.',
    states: {
      live: {
        status: 'verified',
        summary: 'X-Hub-Signature-256 HMAC match confirmed; push event dispatched.',
        payload: `{
  "event": "push",
  "ref": "refs/heads/main",
  "signature": "sha256=9f8e...verified",
  "project_slug": "job-ai",
  "dispatched_pipeline_run": 42
}`,
      },
      degraded: {
        status: 'rejected',
        summary: 'Missing or mismatched HMAC signature blocks spoofing cleanly.',
        payload: `{
  "status_code": 401,
  "detail": "Invalid or missing X-Hub-Signature-256 header",
  "action": "AUDIT_LOG_RECORDED",
  "pipeline_triggered": false
}`,
      },
    },
  },
  {
    id: 'ci-pipeline',
    label: 'CI Pipeline',
    subtitle: 'Stage Execution',
    icon: GitBranch,
    endpoint: 'POST /api/v1/pipelines/{id}/trigger',
    rule: 'Tracks stage transitions, commit hashes, and workflow YAML linkage.',
    states: {
      live: {
        status: 'passed',
        summary: 'Checkout, pytest (42 integration & unit tests), container build, and Trivy scan passed.',
        payload: `{
  "run_number": 42,
  "workflow_file": ".github/workflows/deploy.yml",
  "stages": ["checkout", "test", "build", "scan", "rollout"],
  "duration_seconds": 48,
  "conclusion": "success"
}`,
      },
      degraded: {
        status: 'gated',
        summary: 'Terraform approval gate holds apply when requires_approval=true.',
        payload: `{
  "stage": "terraform-apply",
  "status_code": 403,
  "detail": "Plan approval is required before applying changes",
  "diff": { "add": 1, "change": 0, "destroy": 0 }
}`,
      },
    },
  },
  {
    id: 'runtime',
    label: 'Container / Pod',
    subtitle: 'Docker & K8s',
    icon: Layers,
    endpoint: 'GET /api/v1/kubernetes/pods?namespace=production',
    rule: 'Subtracts inactive_file page cache from cgroups RAM; masks sensitive env vars.',
    states: {
      live: {
        status: 'running',
        summary: 'Live working-set RAM and replica readiness read directly from daemons.',
        payload: `{
  "container": "job-ai-api",
  "working_set_ram_mb": 184.2,
  "k8s_deployment": "job-ai-deployment",
  "ready_replicas": "3/3",
  "env_secret_keys": ["DATABASE_URL=••••••••:5432/ops"]
}`,
      },
      degraded: {
        status: 'degraded',
        summary: 'Exposes concrete waiting reason instead of generic Pending state.',
        payload: `{
  "pod": "job-ai-worker-4f11c",
  "phase": "Pending",
  "container_waiting_reason": "CrashLoopBackOff",
  "restarts": 4,
  "action_available": "inspect logs / rolling restart"
}`,
      },
    },
  },
  {
    id: 'telemetry',
    label: 'PromQL / Loki',
    subtitle: 'Range & Logs',
    icon: BarChart2,
    endpoint: 'POST /api/v1/monitoring/query_range',
    rule: 'MetricsSnapshot and LogStreamResult return explicit live vs. offline unions.',
    states: {
      live: {
        status: 'live',
        summary: 'Real range vectors plotted against empirical timestamps and Loki streams.',
        payload: `{
  "source": "live",
  "query": "rate(http_requests_total[5m])",
  "request_rate_rps": 142.8,
  "p95_latency_ms": 38.4,
  "loki_error_count": 0
}`,
      },
      degraded: {
        status: 'offline',
        summary: 'Zero synthetic charts or fake online lights when TSDB is unreachable.',
        payload: `{
  "source": "offline",
  "is_connected": false,
  "series": [],
  "setup_hint": "docker compose up -d prometheus loki"
}`,
      },
    },
  },
  {
    id: 'incident-audit',
    label: 'Incident / Audit',
    subtitle: 'MTTR & Vault',
    icon: ShieldCheck,
    endpoint: 'POST /api/v1/incidents & GET /api/v1/security/audit-logs',
    rule: 'Owner isolation, viewer read-only enforcement, and enc:v1 reveal logging.',
    states: {
      live: {
        status: 'audited',
        summary: 'Outages compute real MTTR timestamps and vault decrypts append AuditLog.',
        payload: `{
  "mttr_minutes": 11.4,
  "vault_cipher": "enc:v1 (16-byte nonce + HMAC-SHA256 CTR)",
  "latest_audit_action": "SECRET_ENV_EXPORTED",
  "viewer_role_blocked": true
}`,
      },
      degraded: {
        status: 'alerting',
        summary: 'Alert breach correlates Prometheus metrics and Loki errors cleanly.',
        payload: `{
  "incident_id": "inc-8f21",
  "severity": "critical",
  "telemetry_source": "offline",
  "evidence_metrics": "Prometheus unavailable; no fabricated breach"
}`,
      },
    },
  },
];

const WORKFLOW_CAPABILITIES = [
  {
    group: 'Sources & Triggers',
    items: [
      {
        title: 'Push to Deploy & Webhooks',
        desc: 'Mandatory X-Hub-Signature-256 HMAC verification rejects unauthenticated webhook calls with HTTP 401.',
      },
      {
        title: 'Guided Service Onboarding',
        desc: 'Create project slug, CI/CD workflow, approval-gated HCL workspace, and masked secret in one flow.',
      },
      {
        title: 'GitHub Actions Dispatch',
        desc: 'Register workflows cleanly and inspect stage-by-stage completion telemetry.',
      },
    ],
  },
  {
    group: 'Runtimes & Provisioning',
    items: [
      {
        title: 'Docker Container Lifecycle',
        desc: 'Inspect CPU, working-set RAM, masked env vars, and stream logs straight from docker.sock.',
      },
      {
        title: 'Kubernetes Workloads',
        desc: 'Surface waiting/terminated pod reasons, adjust replica scales, and execute rolling restarts.',
      },
      {
        title: 'Approval-Gated Terraform',
        desc: 'Plan diffs reset approvals on HCL edits and enforce human review before Apply or Destroy.',
      },
    ],
  },
  {
    group: 'Telemetry & Compliance',
    items: [
      {
        title: 'PromQL & LogQL Workbenches',
        desc: 'Execute direct Prometheus and Loki queries with explicit live vs. offline source reporting.',
      },
      {
        title: 'SRE Incident War Room',
        desc: 'Correlate failing service alerts and track real MTTR across resolved outage timestamps.',
      },
      {
        title: 'enc:v1 Vault & Trivy Scanner',
        desc: 'Encrypt secrets with random 16-byte nonces, log plaintext reveals, bulk-import .env files, and inspect Trivy CVE grades.',
      },
    ],
  },
];

const FEATURE_PILLARS = [
  {
    id: 'trace',
    tab: 'Per-Project Trace',
    icon: FolderGit2,
    heading: 'Follow a single repository across every runtime layer',
    summary:
      'Open any registered project slug (like job-ai) to trace linked CI/CD runs, matching Docker containers, Kubernetes pods, Terraform stacks, active incidents, scoped vault keys, and Loki logs in one workspace.',
    bullets: [
      'Slug-matched cross-layer discovery across Docker, Kubernetes, and Terraform',
      'Direct environment scoping (production, staging, development) with webhook copy card',
      'Honest runtime probes: offline daemons never fabricate green badges',
    ],
    codeTitle: 'GET /api/v1/projects/{id}',
    code: `{
  "name": "Job_AI",
  "slug": "job-ai",
  "default_branch": "main",
  "correlated": {
    "pipelines": 1,
    "containers": ["job-ai-api"],
    "deployments": ["job-ai-deployment (3/3 Ready)"],
    "terraform": ["job-ai-staging (planned)"]
  }
}`,
  },
  {
    id: 'iac',
    tab: 'Terraform Gate',
    icon: Binary,
    heading: 'Block unapproved infrastructure apply and destroy calls',
    summary:
      'Every Terraform workspace writes to an isolated directory. Plan output is parsed into exact add/change/destroy counts, and any edit to main.tf resets approval until an operator signs off.',
    bullets: [
      'Isolated workspace execution for init, validate, plan, apply, and destroy',
      'HTTP 403 Forbidden enforced server-side when requires_approval is active',
      'Full run history logs and state resource inspection per workspace',
    ],
    codeTitle: 'POST /api/v1/terraform/workspaces/{id}/apply',
    code: `{
  "status_code": 403,
  "detail": "Terraform apply blocked: Plan approval is required before applying infrastructure changes.",
  "parsed_diff": { "add": 2, "change": 1, "destroy": 0 },
  "gate": "POST /workspaces/{id}/approve required"
}`,
  },
  {
    id: 'k8s',
    tab: 'Containers & K8s',
    icon: Layers,
    heading: 'Real container working-set metrics and Kubernetes pod reasons',
    summary:
      'Reads Docker stats from cgroups while subtracting inactive_file page cache, surfaces Kubernetes CrashLoopBackOff or waiting reasons directly, and executes live scaling or rolling restarts.',
    bullets: [
      'Docker working-set RAM calculation aligned with docker stats',
      'Automatic sensitive environment variable masking before serialization',
      'Live Kubernetes replica scaling and rolling rollout annotation patching',
    ],
    codeTitle: 'GET /api/v1/kubernetes/pods?namespace=production',
    code: `[
  {
    "name": "job-ai-deployment-7b89f899-9q2kx",
    "phase": "Running",
    "status": "Running",
    "ready_containers": "1/1",
    "restarts": 0,
    "node": "kind-control-plane"
  }
]`,
  },
  {
    id: 'sre',
    tab: 'PromQL & War Room',
    icon: Flame,
    heading: 'Deterministic SRE correlation with explicit offline boundaries',
    summary:
      'MetricsSnapshot and LogStreamResult return explicit live or offline sources. When an incident is declared or an alert rule triggers, OpsPilot attaches real PromQL and LogQL context without fabricating metrics.',
    bullets: [
      'Concurrent subsystem probes across DB, Docker, K8s, Prometheus, Loki, Terraform, Trivy',
      'Real resolved-timestamp MTTR tracking (0.0m when no resolved incidents exist)',
      'Visual PromQL alert threshold builder tied directly to incident lifecycle transitions',
    ],
    codeTitle: 'GET /api/v1/dashboard/subsystems',
    code: `{
  "overall_status": "degraded",
  "online_count": 3,
  "total_count": 7,
  "subsystems": [
    { "id": "database", "status": "online" },
    { "id": "prometheus", "status": "offline", "setup_hint": "docker compose up -d prometheus" }
  ]
}`,
  },
  {
    id: 'security',
    tab: 'Vault & Trivy',
    icon: ShieldCheck,
    heading: 'Authenticated secret vault and audited Trivy scanning',
    summary:
      'Secrets are encrypted at rest with per-record 16-byte nonces (enc:v1 HMAC-SHA256 CTR + integrity tag), masked in every list query, and audited on bulk .env import/export, reveal, or Trivy scan.',
    bullets: [
      'Read-only viewer role protection and cross-user resource ownership checks',
      'Bulk KEY=VALUE .env import and audited .env bundle export per environment',
      'Explicit trivy_cli vs advisory_fallback reporting on every container scan',
    ],
    codeTitle: 'POST /api/v1/security/secrets/{id}/reveal',
    code: `{
  "key": "STRIPE_SECRET_KEY",
  "masked_in_list": "••••••••••••7890",
  "encryption": "enc:v1 (nonce + HMAC-SHA256 CTR + MAC)",
  "audit_action": "SECRET_REVEALED",
  "rbac": "writer role + owner verified"
}`,
  },
];

const ARCHITECTURE_DIFF = [
  {
    layer: 'Primary Purpose',
    paas: 'Self-hosted PaaS to deploy web apps, databases, and Traefik SSL onto VPS nodes (Coolify / Dokploy)',
    opspilot:
      'Internal Developer Platform unifying GitHub CI/CD, Docker, Kubernetes clusters, Terraform gates, and SRE telemetry',
  },
  {
    layer: 'Container & Cluster Orchestration',
    paas: 'Docker Engine, Compose stacks, SSH remote servers, or Docker Swarm',
    opspilot:
      'Local Docker daemon telemetry + Kubernetes Deployments, Pods, Services, replica scaling & rolling restarts',
  },
  {
    layer: 'Infrastructure Provisioning',
    paas: 'Server setup scripts, one-click app/DB templates, and S3 scheduled backups',
    opspilot:
      'Isolated Terraform HCL workspaces with parsed diffs and server-enforced HTTP 403 approval gates',
  },
  {
    layer: 'Observability & Incident Triage',
    paas: 'Server metrics, Sentinel charts, container logs, and webhook notifications',
    opspilot:
      'PromQL range charts & Loki LogQL consoles, Grafana provisioning, alert builders, and Incident War Room',
  },
  {
    layer: 'Governance & Static Demo',
    paas: 'Teams, RBAC roles, SSO providers, and SSH server access',
    opspilot:
      'Centralized viewer/owner RBAC, enc:v1 .env vault, Trivy scan source tracking, and Vercel Sandbox Demo',
  },
];

const CopyBar = ({ command }) => {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      className="group inline-flex items-center gap-3 px-4 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.09] hover:border-white/[0.22] transition-colors duration-150 font-mono text-xs text-[#B4BDC9] max-w-full"
    >
      <span className="text-[#8B95A7] select-none">$</span>
      <span className="truncate text-white">{command}</span>
      {copied ? (
        <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-[#8B95A7] group-hover:text-white flex-shrink-0 transition-colors duration-150" />
      )}
    </button>
  );
};

export const Landing = () => {
  const { enterSandboxDemo } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeConsoleTab, setActiveConsoleTab] = useState('projects');
  const [activeLayerId, setActiveLayerId] = useState('runtime');
  const [workbenchMode, setWorkbenchMode] = useState('live');
  const [activePillarId, setActivePillarId] = useState('trace');
  const [launchingSandbox, setLaunchingSandbox] = useState(false);
  const [demoApproved, setDemoApproved] = useState(false);

  const activeConsoleView =
    CONSOLE_VIEWS.find((v) => v.id === activeConsoleTab) || CONSOLE_VIEWS[0];
  const activeLayer =
    WORKBENCH_LAYERS.find((l) => l.id === activeLayerId) || WORKBENCH_LAYERS[0];
  const activeLayerTelemetry = activeLayer.states[workbenchMode];
  const activePillar =
    FEATURE_PILLARS.find((p) => p.id === activePillarId) || FEATURE_PILLARS[0];

  const handleSandboxLaunch = async (targetPath = '/console') => {
    setLaunchingSandbox(true);
    try {
      await enterSandboxDemo();
      navigate(typeof targetPath === 'string' ? targetPath : '/console');
    } finally {
      setLaunchingSandbox(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      {/* Hairline Sticky Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/[0.09] bg-[#050507]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white text-[#050507] flex items-center justify-center">
                <Terminal className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="font-display font-bold text-base tracking-tight text-white">
                OpsPilot
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-xs font-medium text-[#8B95A7]"
            >
              <a href="#preview" className="hover:text-white transition-colors duration-150">
                Console
              </a>
              <a href="#workflow" className="hover:text-white transition-colors duration-150">
                Workbench
              </a>
              <a href="#features" className="hover:text-white transition-colors duration-150">
                Contracts
              </a>
              <a href="#comparison" className="hover:text-white transition-colors duration-150">
                Compare
              </a>
              <a href="#quickstart" className="hover:text-white transition-colors duration-150">
                Self-Host
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <a
              href="https://github.com/ChirayuMarathe/Ops_Pilots"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.09] hover:border-white/[0.22] text-xs font-medium text-[#B4BDC9] hover:text-white transition-colors duration-150"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
              <span className="font-mono text-[10px] text-[#8B95A7] border-l border-white/10 pl-2">
                MIT
              </span>
            </a>

            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#B4BDC9] hover:text-white transition-colors duration-150"
            >
              Sign In
            </Link>

            <button
              type="button"
              onClick={() => handleSandboxLaunch('/console')}
              disabled={launchingSandbox}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
            >
              <span>{launchingSandbox ? 'Opening...' : 'Launch Sandbox Demo'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg bg-[#0C0D12] border border-white/10 text-[#B4BDC9]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden px-4 py-4 border-t border-white/[0.09] bg-[#0C0D12] space-y-2 text-xs">
            {[
              { label: 'Console', href: '#preview' },
              { label: 'Workbench', href: '#workflow' },
              { label: 'Contracts', href: '#features' },
              { label: 'Compare', href: '#comparison' },
              { label: 'Self-Host', href: '#quickstart' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-[#B4BDC9] hover:text-white hover:bg-[#14161F]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleSandboxLaunch('/console')}
                className="w-full py-2.5 rounded-lg bg-white text-[#050507] font-semibold"
              >
                Launch Sandbox Demo
              </button>
              <Link
                to="/login"
                className="w-full py-2.5 rounded-lg bg-[#14161F] border border-white/15 text-center text-white font-medium"
              >
                Sign In
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Hairline Structural Framing */}
      <section className="pt-16 sm:pt-24 pb-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09]">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] text-white leading-[1.06]">
            Self-hostable control plane for DevOps delivery and observability.
          </h1>

          <p className="text-sm sm:text-base text-[#B4BDC9] max-w-2xl mx-auto leading-relaxed">
            Trace every repository push through GitHub webhooks, container runtimes, Kubernetes
            workloads, approval-gated Terraform workspaces, Prometheus metrics, Loki logs, and
            an encrypted secret vault—running live or in an instant browser sandbox.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleSandboxLaunch('/console')}
              disabled={launchingSandbox}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{launchingSandbox ? 'Opening Sandbox...' : 'Launch Sandbox Demo'}</span>
            </button>

            <a
              href="#quickstart"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0C0D12] hover:bg-[#14161F] border border-white/[0.14] text-white text-xs font-medium transition-colors duration-150"
            >
              <span>Self-Host Quickstart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="pt-2 flex justify-center">
            <CopyBar command="git clone https://github.com/ChirayuMarathe/Ops_Pilots.git && cd Ops_Pilots && docker compose up -d --build" />
          </div>
        </div>

        {/* Interactive Console Frame */}
        <div id="preview" className="max-w-6xl mx-auto mt-14">
          <div className="rounded-xl border border-white/[0.12] bg-[#0C0D12] overflow-hidden">
            <div className="h-10 px-4 border-b border-white/[0.09] bg-[#14161F] flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
              </div>
              <div className="font-mono text-[11px] text-[#B4BDC9] truncate">
                opspilot · {activeConsoleView.breadcrumb}
              </div>
              <span className="font-mono text-[10px] text-[#8B95A7] hidden sm:inline tabular-nums">
                Console Preview
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[390px]">
              <div className="md:col-span-3 border-b md:border-b-0 md:border-r border-white/[0.09] bg-[#050507] p-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="px-2.5 py-2 mb-2 rounded-lg bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between text-xs">
                    <span className="font-medium text-white truncate">OpsPilot Core</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                  </div>

                  {CONSOLE_VIEWS.map((view) => {
                    const Icon = view.icon;
                    const active = view.id === activeConsoleTab;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => setActiveConsoleTab(view.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors duration-150 text-left ${
                          active
                            ? 'bg-[#14161F] text-[#00F0FF] border border-[#00F0FF]/40'
                            : 'text-[#8B95A7] hover:text-white hover:bg-[#0C0D12] border border-transparent'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{view.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden md:block pt-3 border-t border-white/[0.09] px-2 text-[11px] font-mono text-[#8B95A7]">
                  Select any screen
                </div>
              </div>

              <div className="md:col-span-9 p-5 sm:p-6 bg-[#0C0D12] flex flex-col justify-between gap-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.09]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-semibold text-base text-white">
                      {activeConsoleView.breadcrumb}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#14161F] border border-white/[0.09] text-[#B4BDC9]">
                      {activeConsoleView.actionHint}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSandboxLaunch(
                        activeConsoleTab === 'deploy' ? '/console/deploy' : '/console'
                      )
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors duration-150"
                  >
                    Open {activeConsoleView.label}
                  </button>
                </div>

                {activeConsoleTab === 'projects' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { name: 'job-ai-api', sub: 'FastAPI container · port 8000', icon: Box, status: 'emerald' },
                      { name: 'inference-worker', sub: 'Kubernetes 3/3 Ready pods', icon: Layers, status: 'emerald' },
                      { name: 'postgres-db', sub: 'postgres:16-alpine · healthy', icon: Database, status: 'emerald' },
                      { name: 'job-ai-staging', sub: 'Terraform +1 to add (gated)', icon: Binary, status: 'amber' },
                      { name: 'promql-loki', sub: '142.8 rps · 0.02% 5xx', icon: BarChart2, status: 'emerald' },
                      { name: 'trivy-vault', sub: 'enc:v1 secrets · audited', icon: Lock, status: 'emerald' },
                    ].map((svc) => {
                      const SvcIcon = svc.icon;
                      return (
                        <div
                          key={svc.name}
                          className="p-4 rounded-xl bg-[#050507] border border-white/[0.09] flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-white truncate">{svc.name}</span>
                            <div className="flex items-center gap-2">
                              <SvcIcon className="w-3.5 h-3.5 text-[#8B95A7]" />
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  svc.status === 'amber' ? 'bg-amber-400' : 'bg-emerald-400'
                                }`}
                              />
                            </div>
                          </div>
                          <div className="font-mono text-[11px] text-[#8B95A7] truncate tabular-nums">
                            {svc.sub}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeConsoleTab === 'deploy' && (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono">
                      {[
                        'Select Blueprint',
                        'Slug & Repo',
                        'Pipeline + IaC Gate',
                        'Live Stack Trace',
                      ].map((stepLabel, idx) => (
                        <div
                          key={stepLabel}
                          className={`p-3 rounded-xl border ${
                            idx === 2
                              ? 'bg-[#14161F] border-[#00F0FF]/45 text-white'
                              : 'bg-[#050507] border-white/[0.09] text-[#8B95A7]'
                          }`}
                        >
                          {stepLabel}
                        </div>
                      ))}
                    </div>
                    <div className="p-4 rounded-xl bg-[#050507] border border-white/[0.09] font-mono text-[11px] text-[#B4BDC9] space-y-1.5 tabular-nums">
                      <div>[1] POST /api/v1/projects -&gt; /analytics-api persisted</div>
                      <div>[2] POST /api/v1/pipelines -&gt; .github/workflows/deploy.yml dispatched</div>
                      <div>[3] POST /api/v1/terraform/workspaces -&gt; requires_approval: true</div>
                      <div>[4] Redirect -&gt; /console/projects/analytics-api</div>
                    </div>
                  </div>
                )}

                {activeConsoleTab === 'pipelines' && (
                  <div className="space-y-2.5 font-mono text-xs">
                    {[
                      { stage: 'Run Tests (pytest -v)', detail: '42 tests verified', status: 'passed' },
                      { stage: 'Build Container Image', detail: 'ghcr.io/opspilot/job-ai:v1.4.0', status: 'passed' },
                      { stage: 'Security Scan (Trivy)', detail: 'CVE report + scan_source tracked', status: 'passed' },
                      { stage: 'Kubernetes Rollout', detail: 'ns/production · 3/3 pods ready', status: 'passed' },
                    ].map((item) => (
                      <div
                        key={item.stage}
                        className="p-3.5 rounded-xl bg-[#050507] border border-white/[0.09] flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="text-white">{item.stage}</span>
                        <div className="flex items-center gap-3 text-[11px]">
                          <span className="text-[#8B95A7] tabular-nums">{item.detail}</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeConsoleTab === 'kubernetes' && (
                  <div className="rounded-xl border border-white/[0.09] bg-[#050507] overflow-hidden text-xs font-mono">
                    <div className="grid grid-cols-4 px-4 py-2.5 border-b border-white/[0.09] text-[#8B95A7] text-[11px] uppercase">
                      <span>Workload</span>
                      <span>Ready</span>
                      <span>Status</span>
                      <span className="text-right">Node</span>
                    </div>
                    <div className="divide-y divide-white/[0.07]">
                      <div className="grid grid-cols-4 px-4 py-3 text-white tabular-nums">
                        <span className="truncate">job-ai-7b89f899-9q2kx</span>
                        <span>1/1</span>
                        <span className="text-emerald-400">Running</span>
                        <span className="text-right text-[#8B95A7]">kind-control-plane</span>
                      </div>
                      <div className="grid grid-cols-4 px-4 py-3 text-white tabular-nums">
                        <span className="truncate">billing-worker-4f11c</span>
                        <span>0/1</span>
                        <span className="text-rose-400">CrashLoopBackOff</span>
                        <span className="text-right text-[#8B95A7]">kind-worker-1</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeConsoleTab === 'terraform' && (
                  <div className="space-y-4 text-xs">
                    <div className="p-4 rounded-xl bg-[#050507] border border-white/[0.09] flex flex-wrap items-center justify-between gap-3">
                      <div className="font-mono space-y-1 tabular-nums">
                        <div className="text-white">
                          Plan Diff: <span className="text-emerald-400">+1 add</span> ·{' '}
                          <span className="text-amber-400">~0 change</span> ·{' '}
                          <span className="text-rose-400">-0 destroy</span>
                        </div>
                        <div className="text-[#8B95A7] text-[11px]">
                          {demoApproved
                            ? 'Plan approved by operator. Apply & Destroy unlocked.'
                            : 'Apply & Destroy return HTTP 403 until operator approves.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDemoApproved((prev) => !prev)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                          demoApproved
                            ? 'bg-emerald-500 text-[#050507]'
                            : 'bg-amber-400 hover:bg-amber-300 text-[#050507]'
                        }`}
                      >
                        {demoApproved ? 'Approved (Reset)' : 'Simulate Plan Approval'}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-[#050507] border border-white/[0.09] font-mono text-[11px] text-[#E2E8F0] overflow-x-auto overscroll-contain">
{`resource "local_file" "job_ai_env" {
  filename = "\${path.module}/job_ai.env"
  content  = "APP_ENV=staging\\nPORT=8000"
}`}
                    </pre>
                  </div>
                )}

                {activeConsoleTab === 'observability' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    {[
                      { name: 'Metadata Store', status: 'online', detail: 'SELECT 1 verified' },
                      { name: 'Docker Engine SDK', status: 'offline', detail: 'Attach /var/run/docker.sock' },
                      { name: 'Kubernetes Client', status: 'online', detail: 'kind-opspilot (1 node)' },
                      { name: 'Secrets Vault', status: 'online', detail: 'enc:v1 nonce + HMAC tag' },
                    ].map((sub) => (
                      <div
                        key={sub.name}
                        className="p-3.5 rounded-xl bg-[#050507] border border-white/[0.09] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-white font-sans font-medium">{sub.name}</div>
                          <div className="text-[11px] text-[#8B95A7] mt-0.5">{sub.detail}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase border ${
                            sub.status === 'online'
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                              : 'bg-rose-500/10 text-rose-300 border-rose-500/25'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#8B95A7]">
                  <span>Click any view in the console sidebar to preview</span>
                  <span>No synthetic green lights when daemons are offline</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 5-Layer Control-Plane Workbench */}
      <section
        id="workflow"
        className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09] bg-[#0C0D12]"
      >
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Interactive 5-Layer Control-Plane Workbench
              </h2>
              <p className="text-sm text-[#B4BDC9] leading-relaxed">
                Click any stage from Git push to incident compliance, and switch telemetry states to
                inspect real endpoint contracts in healthy and degraded conditions.
              </p>
            </div>

            <div className="inline-flex rounded-lg bg-[#050507] border border-white/[0.09] p-1 self-start md:self-auto">
              {[
                { id: 'live', label: 'Healthy Live State' },
                { id: 'degraded', label: 'Degraded / Offline State' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setWorkbenchMode(mode.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors duration-150 ${
                    workbenchMode === mode.id
                      ? mode.id === 'live'
                        ? 'bg-[#00F0FF] text-[#050507] font-semibold'
                        : 'bg-amber-400 text-[#050507] font-semibold'
                      : 'text-[#8B95A7] hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.09] bg-[#050507] overflow-hidden">
            {/* Horizontal 5-Layer Hairline Selector Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.09] border-b border-white/[0.09]">
              {WORKBENCH_LAYERS.map((layer, index) => {
                const Icon = layer.icon;
                const isSelected = layer.id === activeLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setActiveLayerId(layer.id)}
                    className={`p-4 text-left transition-colors duration-150 flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#14161F] text-white'
                        : 'bg-[#050507] text-[#B4BDC9] hover:bg-[#0C0D12]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 ${
                            isSelected ? 'text-[#00F0FF]' : 'text-[#8B95A7]'
                          }`}
                        />
                        <span className="font-display font-semibold text-xs truncate">
                          {layer.label}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#8B95A7] truncate">
                        {layer.subtitle}
                      </div>
                    </div>
                    {index < WORKBENCH_LAYERS.length - 1 && (
                      <ArrowRight
                        className={`w-3.5 h-3.5 flex-shrink-0 hidden lg:block ${
                          isSelected ? 'text-[#00F0FF]' : 'text-[#8B95A7]/50'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Layer Telemetry Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.09]">
              <div className="lg:col-span-5 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#00F0FF]">{activeLayer.endpoint}</span>
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase border ${
                      workbenchMode === 'live'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {activeLayerTelemetry.status}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {activeLayerTelemetry.summary}
                  </h3>
                  <p className="text-xs text-[#B4BDC9] leading-relaxed">{activeLayer.rule}</p>
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSandboxLaunch('/console')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors duration-150"
                  >
                    <span>Test in Live Sandbox</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#0C0D12] p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#8B95A7]">
                  <span>Telemetry Response Snapshot</span>
                  <span>
                    {workbenchMode === 'live' ? 'source: live' : 'honest degraded boundary'}
                  </span>
                </div>
                <pre className="p-4 rounded-lg bg-[#050507] border border-white/[0.09] font-mono text-xs text-[#E2E8F0] overflow-x-auto overscroll-contain leading-relaxed tabular-nums">
                  {activeLayerTelemetry.payload}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Capabilities Grid */}
      <section className="py-16 lg:py-20 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Everything required to operate and audit workloads
            </h2>
            <p className="text-sm text-[#B4BDC9] leading-relaxed">
              Designed so new builders see clear causal explanations at every step while platform
              engineers retain strict RBAC, plan gates, and audit compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border border-white/[0.09] rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-white/[0.09] bg-[#0C0D12]">
            {WORKFLOW_CAPABILITIES.map((column) => (
              <div key={column.group} className="flex flex-col">
                <div className="px-5 py-3.5 border-b border-white/[0.09] bg-[#14161F] font-mono text-xs font-medium text-white">
                  {column.group}
                </div>
                <div className="divide-y divide-white/[0.08] flex-1">
                  {column.items.map((item) => (
                    <div key={item.title} className="p-5 space-y-1.5">
                      <h3 className="text-sm font-display font-semibold text-white">{item.title}</h3>
                      <p className="text-xs text-[#8B95A7] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Backend Contract Explorer */}
      <section id="features" className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09] bg-[#0C0D12]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                Inspect real backend contracts before deploying
              </h2>
              <p className="text-sm text-[#B4BDC9]">
                Every workflow maps directly to Pydantic v2 schemas and verified FastAPI endpoints.
              </p>
            </div>
            <div className="font-mono text-xs text-[#8B95A7] tabular-nums">
              42 pytest suites · 4 Playwright specs · RBAC + AuditLog
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FEATURE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const selected = pillar.id === activePillarId;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors duration-150 ${
                    selected
                      ? 'bg-white text-[#050507] border-white font-semibold'
                      : 'bg-[#050507] text-[#B4BDC9] border-white/[0.09] hover:border-white/[0.22] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pillar.tab}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 rounded-xl bg-[#050507] border border-white/[0.09]">
            <div className="lg:col-span-6 space-y-5">
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-white">
                {activePillar.heading}
              </h3>
              <p className="text-sm text-[#B4BDC9] leading-relaxed">{activePillar.summary}</p>
              <ul className="space-y-2.5 text-xs text-[#E2E8F0]">
                {activePillar.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] mt-1.5 flex-shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6 rounded-xl bg-[#0C0D12] border border-white/[0.09] overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 border-b border-white/[0.09] bg-[#14161F] flex items-center justify-between font-mono text-[11px] text-[#8B95A7]">
                <span>{activePillar.codeTitle}</span>
                <span>JSON Contract</span>
              </div>
              <pre className="p-4 text-xs font-mono text-[#E2E8F0] overflow-x-auto overscroll-contain leading-relaxed tabular-nums flex-1">
                {activePillar.code}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Comparison Table */}
      <section id="comparison" className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Where OpsPilot fits beside Coolify &amp; Dokploy
            </h2>
            <p className="text-sm text-[#B4BDC9] leading-relaxed">
              Coolify and Dokploy excel at VPS PaaS hosting with Traefik SSL and Nixpacks builds.
              OpsPilot brings unified control-plane clarity to Kubernetes clusters, approval-gated
              Terraform workspaces, and SRE observability correlation.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.09] bg-[#14161F] font-mono text-[11px] uppercase tracking-wider text-[#8B95A7]">
                    <th className="py-3.5 px-5">Layer</th>
                    <th className="py-3.5 px-5">Self-Hosted PaaS (Coolify / Dokploy)</th>
                    <th className="py-3.5 px-5 text-white">OpsPilot IDP &amp; Observability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {ARCHITECTURE_DIFF.map((row) => (
                    <tr key={row.layer} className="hover:bg-[#14161F]/60 transition-colors">
                      <td className="py-4 px-5 font-display font-semibold text-white whitespace-nowrap">
                        {row.layer}
                      </td>
                      <td className="py-4 px-5 text-[#8B95A7] leading-relaxed">{row.paas}</td>
                      <td className="py-4 px-5 text-[#E2E8F0] leading-relaxed">{row.opspilot}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Self-Host Quickstart & Live Sandbox */}
      <section id="quickstart" className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-white/[0.09] bg-[#0C0D12]">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Self-host locally or run the interactive Sandbox Demo
            </h2>
            <p className="text-sm text-[#B4BDC9]">
              Boot PostgreSQL, FastAPI, React, Prometheus, Loki, and Grafana via Docker Compose—or
              inspect the full console immediately in your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-white/[0.09] rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-white/[0.09] bg-[#050507]">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display font-semibold text-sm text-white">
                  <Server className="w-4 h-4 text-[#00F0FF]" />
                  <span>Docker Compose Stack</span>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#14161F] border border-white/[0.09] text-[#B4BDC9]">
                  MIT Open Source
                </span>
              </div>
              <div className="space-y-2">
                <CopyBar command="git clone https://github.com/ChirayuMarathe/Ops_Pilots.git" />
                <CopyBar command="cd Ops_Pilots && docker compose up -d --build" />
              </div>
              <p className="text-xs text-[#8B95A7] font-mono tabular-nums">
                UI: localhost:3000 · API: localhost:8000/api/v1/docs · Grafana: localhost:3001
              </p>
            </div>

            <div className="p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-display font-semibold text-sm text-white">
                  <FileText className="w-4 h-4 text-[#00F0FF]" />
                  <span>Interactive Guided Deploy Sandbox</span>
                </div>
                <p className="text-xs text-[#B4BDC9] leading-relaxed">
                  Walk through selecting a blueprint, connecting CI/CD, gating Terraform plans, and
                  inspecting correlated stacks in{' '}
                  <span className="font-mono text-white">/console/projects/:slug</span>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleSandboxLaunch('/console/deploy')}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors duration-150"
                >
                  Open Guided Deploy Wizard
                </button>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.14] hover:border-white/[0.28] text-white text-xs font-medium transition-colors duration-150"
                >
                  Connect Remote Backend
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Footer */}
      <footer className="py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8B95A7]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-white text-[#050507] flex items-center justify-center">
              <Terminal className="w-3.5 h-3.5" />
            </div>
            <span className="font-display font-semibold text-white">OpsPilot</span>
            <span>· MIT Open-Source Software</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono">
            <button
              type="button"
              onClick={() => handleSandboxLaunch('/console/deploy')}
              className="text-[#B4BDC9] hover:text-white transition-colors"
            >
              Guided Deploy
            </button>
            <button
              type="button"
              onClick={() => handleSandboxLaunch('/console')}
              className="text-[#B4BDC9] hover:text-white transition-colors"
            >
              Sandbox Console
            </button>
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <a
              href="https://github.com/ChirayuMarathe/Ops_Pilots"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
