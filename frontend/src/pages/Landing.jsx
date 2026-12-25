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
  Webhook,
  Activity,
  Cpu,
  HardDrive,
  Search,
  Plus,
  Minus,
} from 'lucide-react';

const CANVAS_NODES = [
  {
    id: 'job-ai-api',
    name: 'job-ai-api',
    kind: 'Application · FastAPI',
    meta: 'ops-pilots-anuz.vercel.app',
    status: 'Running',
    tone: 'emerald',
    icon: Box,
    detail: 'Working-set RAM: 184.2 MB · /api/v1/health 200 OK',
  },
  {
    id: 'ci-deploy',
    name: 'ci-deploy.yml',
    kind: 'Pipeline · Actions',
    meta: 'Run #42 · 43 tests pass',
    status: 'Passed',
    tone: 'emerald',
    icon: GitBranch,
    detail: 'POST /api/v1/github/webhooks verified via X-Hub-Signature-256 HMAC',
  },
  {
    id: 'postgres-db',
    name: 'opspilot-db',
    kind: 'PostgreSQL 16',
    meta: 'SELECT 1 verified',
    status: 'Healthy',
    tone: 'emerald',
    icon: Database,
    detail: '15 Alembic-managed SQLAlchemy tables · readiness probe online',
  },
  {
    id: 'k8s-worker',
    name: 'inference-worker',
    kind: 'Kubernetes · Deployment',
    meta: 'ns/production · 3/3 ready',
    status: 'Running',
    tone: 'emerald',
    icon: Layers,
    detail: 'Surfaces real CrashLoopBackOff / waiting reasons and rolling restarts',
  },
  {
    id: 'tf-staging',
    name: 'job-ai-staging',
    kind: 'Terraform · Workspace',
    meta: '+1 add ~0 -0 (-out=tfplan)',
    status: 'Gated 403',
    tone: 'amber',
    icon: Binary,
    detail: 'Apply and Destroy locked with HTTP 403 until explicit operator approval',
  },
  {
    id: 'prometheus',
    name: 'prometheus',
    kind: 'Metrics · PromQL',
    meta: '142.8 rps · p95 38.4ms',
    status: 'Live Series',
    tone: 'emerald',
    icon: BarChart2,
    detail: 'Explicit source: live | offline DTOs with rolling query_range curves',
  },
  {
    id: 'loki-logs',
    name: 'grafana-loki',
    kind: 'Logs · LogQL',
    meta: '{project="job-ai"}',
    status: 'Streaming',
    tone: 'emerald',
    icon: Terminal,
    detail: 'Structured LogStreamResult correlation tied directly to Incident War Room',
  },
  {
    id: 'vault-trivy',
    name: 'vault-scanner',
    kind: 'enc:v1 · Trivy',
    meta: '••••••••7890 · audited',
    status: 'Verified',
    tone: 'emerald',
    icon: Lock,
    detail: '16-byte nonce + HMAC-SHA256 CTR secrets + Trivy CVE source tracking',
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
        summary: 'Checkout, pytest (43 integration & unit tests), container build, and Trivy scan passed.',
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

const PIPELINE_TERMINAL_TABS = {
  actions: {
    label: 'GitHub Actions',
    status: 'Passing · 43 specs',
    lines: [
      '12:04:01  webhook   X-Hub-Signature-256 HMAC verified for ref=main',
      '12:04:04  dispatch  workflow=.github/workflows/ci.yml ref=main@4c23a62',
      '12:04:19  pytest    43 passed in backend/tests (RBAC, Alembic, Terraform)',
      '12:04:31  trivy     scanned opspilot-backend:v0.1.0 (0 critical, 0 high)',
      '12:04:39  rollout   Job_AI staging -> 3/3 pods Ready (zero downtime)',
    ],
  },
  docker: {
    label: 'Docker Stats',
    status: 'Working-Set',
    lines: [
      '12:05:01  socket    connected /var/run/docker.sock (API v1.46)',
      '12:05:02  cgroups   mem_usage=334.2MB inactive_file=150.0MB -> working_set=184.2MB',
      '12:05:03  redact    masked DATABASE_URL & GITHUB_TOKEN prior to serialization',
      '12:05:05  metrics   cpu_percent=12.4% pids=18 restart_count=0 status=running',
    ],
  },
  kubernetes: {
    label: 'K8s Rollout',
    status: 'ns/production',
    lines: [
      '12:06:01  cluster   context kind-opspilot (Kubernetes v1.31, 2 nodes Ready)',
      '12:06:02  deploy    job-ai-deployment replicas=3/3 updated=3 available=3',
      '12:06:04  probe     billing-worker-4f11c waiting_reason=CrashLoopBackOff (surfacing)',
      '12:06:06  action    operator triggered rolling restart -> audit_log appended',
    ],
  },
};

const RUNTIME_SANDBOX_TABS = {
  terraform: {
    label: 'terraform',
    status: 'GATED 403',
    lines: [
      '$ terraform init && terraform plan -no-color -out=tfplan',
      '✓ Workspace isolated at terraform_workspaces/job-ai-staging',
      '✓ Parsed diff: +1 add · ~0 change · -0 destroy (tfplan locked)',
      '$ POST /api/v1/terraform/workspaces/job-ai-staging/apply',
      '✕ HTTP 403 Forbidden: operator approval required before apply/destroy',
    ],
    stats: [
      { label: 'PLAN LOCK', value: '-out=tfplan' },
      { label: 'ADD / CHG / DEL', value: '+1 ~0 -0' },
      { label: 'APPROVAL', value: 'REQUIRED' },
      { label: 'HCL EDIT', value: 'INVALIDATES' },
    ],
  },
  subsystems: {
    label: 'readiness',
    status: 'CONCURRENT',
    lines: [
      '$ GET /api/v1/dashboard/subsystems',
      '✓ database         online   SELECT 1 verified (SQLite / PostgreSQL)',
      '✓ kubernetes       online   kind-opspilot (v1.31, 2 nodes)',
      '✕ docker_engine    offline  mount /var/run/docker.sock to inspect',
      '✕ prometheus       offline  run docker compose up -d prometheus',
    ],
    stats: [
      { label: 'PROBE MODE', value: 'ASYNC' },
      { label: 'SUBSYSTEMS', value: '7 CHECKED' },
      { label: 'FAKE GREEN', value: '0%' },
      { label: 'HINTS', value: 'INCLUDED' },
    ],
  },
  trivy: {
    label: 'trivy',
    status: 'VERIFIED',
    lines: [
      '$ POST /api/v1/security/scan  {"image": "opspilot-backend:v0.1.0"}',
      '✓ Trivy CLI v0.77.0 executed on container rootfs',
      '✓ scan_source="trivy_cli" (distinct from advisory_fallback)',
      '✓ critical=0 · high=0 · medium=1 · persisted to vulnerability_scans',
    ],
    stats: [
      { label: 'SCAN SOURCE', value: 'trivy_cli' },
      { label: 'CRITICAL', value: '0' },
      { label: 'HIGH', value: '0' },
      { label: 'AUDIT LOG', value: 'RECORDED' },
    ],
  },
  vault: {
    label: 'vault',
    status: 'enc:v1',
    lines: [
      '$ POST /api/v1/security/secrets/import (bulk .env import)',
      '✓ Derived enc_key & mac_key via SHA-256 + random 16-byte nonce',
      '✓ Stored enc:v1 ciphertext + HMAC-SHA256 integrity tag',
      '$ GET /api/v1/security/secrets -> returns masked "••••••••••••7890"',
    ],
    stats: [
      { label: 'CIPHER', value: 'enc:v1' },
      { label: 'NONCE', value: '16 BYTES' },
      { label: 'VIEWER ROLE', value: '403 BLOCKED' },
      { label: 'REVEAL', value: 'AUDITED' },
    ],
  },
};

const CONTRACT_TABS = [
  {
    id: 'trace',
    title: 'Per-Project Trace',
    subtitle: 'Correlate pipelines, containers, K8s pods, Terraform, and logs under one slug.',
    filename: 'GET /api/v1/projects/{id}',
    command: 'curl -s https://ops-pilots-anuz.vercel.app/api/v1/health',
    codeLines: [
      '{',
      '  "name": "Job_AI",',
      '  "slug": "job-ai",',
      '  "default_branch": "main",',
      '  "correlated": {',
      '    "pipelines": 1,',
      '    "containers": ["job-ai-api (184.2 MB working-set)"],',
      '    "deployments": ["job-ai-deployment (3/3 Ready)"],',
      '    "terraform": ["job-ai-staging (+1 add, gated)"],',
      '    "secrets_masked": 4',
      '  }',
      '}',
    ],
  },
  {
    id: 'terraform-contract',
    title: 'Terraform 403 Gate',
    subtitle: 'Server-enforced approval lock and HCL change invalidation for -out=tfplan.',
    filename: 'POST /api/v1/terraform/workspaces/{id}/apply',
    command: 'terraform plan -no-color -out=tfplan && terraform apply tfplan',
    codeLines: [
      '{',
      '  "status_code": 403,',
      '  "detail": "Terraform apply blocked: operator approval required.",',
      '  "plan_artifact": "tfplan (locked to current main.tf)",',
      '  "diff": { "add": 1, "change": 0, "destroy": 0 },',
      '  "required_action": "POST /api/v1/terraform/workspaces/{id}/approve"',
      '}',
    ],
  },
  {
    id: 'observability-contract',
    title: 'PromQL & Subsystems',
    subtitle: 'Explicit source: live | offline DTO unions that never invent healthy badges.',
    filename: 'GET /api/v1/dashboard/subsystems',
    command: 'docker compose -f docker-compose.ghcr.yml up -d',
    codeLines: [
      '{',
      '  "overall_status": "degraded",',
      '  "online_count": 3,',
      '  "total_count": 7,',
      '  "subsystems": [',
      '    { "id": "database", "status": "online" },',
      '    { "id": "prometheus", "status": "offline", "setup_hint": "start prometheus" }',
      '  ]',
      '}',
    ],
  },
  {
    id: 'security-contract',
    title: 'Vault enc:v1 & RBAC',
    subtitle: 'Read-only viewer guards, owner isolation, and audited plaintext secret reveals.',
    filename: 'POST /api/v1/security/secrets/{id}/reveal',
    command: 'POST /api/v1/security/secrets/bulk-import',
    codeLines: [
      '{',
      '  "key": "STRIPE_SECRET_KEY",',
      '  "masked_in_list": "••••••••••••7890",',
      '  "envelope": "enc:v1 (16-byte nonce + CTR + HMAC-SHA256)",',
      '  "audit_action": "SECRET_REVEALED",',
      '  "viewer_role_blocked": true',
      '}',
    ],
  },
  {
    id: 'openapi-contract',
    title: 'REST & OpenAPI v1',
    subtitle: '71 REST paths and 81 OpenAPI operations across 13 modular FastAPI routers.',
    filename: 'backend/app/api/v1/router.py',
    command: 'open https://ops-pilots-anuz.vercel.app/api/v1/docs',
    codeLines: [
      'routers = [',
      '  "auth", "dashboard", "projects", "github",',
      '  "pipelines", "docker", "kubernetes", "terraform",',
      '  "monitoring", "logs", "incidents", "security", "health"',
      ']',
      '# 15 SQLAlchemy models managed with Alembic',
      '# Prometheus self-telemetry exposed at /metrics',
    ],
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
      'Local Docker working-set RAM + Kubernetes Deployments, Pods, waiting reasons, scaling & rolling restarts',
  },
  {
    layer: 'Infrastructure Provisioning',
    paas: 'Server setup scripts, one-click app/DB templates, and S3 scheduled backups',
    opspilot:
      'Isolated Terraform HCL workspaces with -out=tfplan locks and HTTP 403 approval gates',
  },
  {
    layer: 'Observability & Incident Triage',
    paas: 'Server metrics, container logs, and webhook notifications',
    opspilot:
      'PromQL query_range charts & Loki LogQL consoles, Grafana provisioning, alert builders, and Incident War Room',
  },
  {
    layer: 'Governance & Static Demo',
    paas: 'Teams, RBAC roles, SSO providers, and SSH server access',
    opspilot:
      'Owner/viewer RBAC, enc:v1 .env vault, Trivy scan source tracking, and instant Vercel Sandbox Demo',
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
      className="group inline-flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.11] hover:border-white/[0.24] transition-colors duration-150 font-mono text-xs text-[#B4BDC9] max-w-full"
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
  const [launchingSandbox, setLaunchingSandbox] = useState(false);

  const [activeCanvasTab, setActiveCanvasTab] = useState('canvas');
  const [selectedNodeId, setSelectedNodeId] = useState('job-ai-api');
  const [canvasZoom, setCanvasZoom] = useState(100);
  const [demoApproved, setDemoApproved] = useState(false);

  const [activeTerminalTab, setActiveTerminalTab] = useState('actions');
  const [activeLayerId, setActiveLayerId] = useState('runtime');
  const [workbenchMode, setWorkbenchMode] = useState('live');
  const [activeSandboxTab, setActiveSandboxTab] = useState('terraform');
  const [activeContractId, setActiveContractId] = useState('trace');

  const selectedNode = CANVAS_NODES.find((n) => n.id === selectedNodeId) || CANVAS_NODES[0];
  const activeTerminal = PIPELINE_TERMINAL_TABS[activeTerminalTab] || PIPELINE_TERMINAL_TABS.actions;
  const activeLayer = WORKBENCH_LAYERS.find((l) => l.id === activeLayerId) || WORKBENCH_LAYERS[0];
  const activeLayerTelemetry = activeLayer.states[workbenchMode];
  const activeSandbox = RUNTIME_SANDBOX_TABS[activeSandboxTab] || RUNTIME_SANDBOX_TABS.terraform;
  const activeContract = CONTRACT_TABS.find((c) => c.id === activeContractId) || CONTRACT_TABS[0];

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
    <div
      className="min-h-screen bg-[#050507] text-white"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, rgba(255,255,255,0.014) 0px, rgba(255,255,255,0.014) 1px, transparent 1px, transparent 7px)',
      }}
    >
      {/* Hairline Sticky Top Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.09] bg-[#050507]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white text-[#050507] flex items-center justify-center">
                <Terminal className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="font-display font-bold text-base tracking-tight text-white">
                OpsPilot
              </span>
            </Link>

            <span className="hidden sm:inline text-white/20 font-mono text-sm select-none">/</span>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-5 text-xs font-medium text-[#8B95A7]"
            >
              <a href="#preview" className="hover:text-white transition-colors duration-150">
                Canvas
              </a>
              <a href="#workflow" className="hover:text-white transition-colors duration-150">
                Workbench
              </a>
              <a href="#telemetry" className="hover:text-white transition-colors duration-150">
                Telemetry
              </a>
              <a href="#features" className="hover:text-white transition-colors duration-150">
                Contracts
              </a>
              <a href="#comparison" className="hover:text-white transition-colors duration-150">
                Compare
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <a
              href="https://github.com/ChirayuMarathe/Ops_Pilots"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.11] hover:border-white/[0.24] text-xs font-medium text-[#B4BDC9] hover:text-white transition-colors duration-150"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
              <span className="font-mono text-[10px] text-[#8B95A7] border-l border-white/10 pl-2">
                MIT · v0.1.0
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
              { label: 'Canvas', href: '#preview' },
              { label: 'Workbench', href: '#workflow' },
              { label: 'Telemetry', href: '#telemetry' },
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

      {/* Architectural Column Container with Dashed Side Guides */}
      <div className="max-w-7xl mx-auto border-x border-dashed border-white/[0.08]">
        {/* Hero Section */}
        <section className="pt-16 sm:pt-24 pb-16 px-4 sm:px-8 border-b border-white/[0.09]">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] text-white leading-[1.06]">
              Self-hostable control plane for DevOps and observability.
            </h1>

            <p className="text-sm sm:text-base text-[#B4BDC9] max-w-2xl mx-auto leading-relaxed">
              Manage GitHub webhooks, container runtimes, Kubernetes workloads, approval-gated
              Terraform workspaces, Prometheus metrics, and Loki logs across all your services
              in one unified platform.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleSandboxLaunch('/console')}
                disabled={launchingSandbox}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
              >
                <span>{launchingSandbox ? 'Opening Sandbox...' : 'Launch Sandbox Demo'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0C0D12] hover:bg-[#14161F] border border-white/[0.14] text-white text-xs font-medium transition-colors duration-150"
              >
                <span>Connect Backend / Sign In</span>
              </Link>
            </div>

            <div className="pt-2 flex justify-center">
              <CopyBar command="docker compose -f docker-compose.ghcr.yml up -d" />
            </div>
          </div>

          {/* Interactive Browser Frame + Dotted Topology Canvas */}
          <div id="preview" className="max-w-6xl mx-auto mt-14">
            <div className="rounded-xl border border-white/[0.12] bg-[#06070A] overflow-hidden shadow-2xl">
              {/* Top Window Chrome */}
              <div className="h-11 px-4 border-b border-white/[0.08] bg-[#0C0D12] flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                </div>

                <div className="hidden sm:block px-4 py-1 rounded-md bg-[#050507] border border-white/[0.08] font-mono text-[11px] text-[#B4BDC9] truncate">
                  ops-pilots.vercel.app/console/projects/job-ai
                </div>

                <button
                  type="button"
                  onClick={() => handleSandboxLaunch('/console/projects/job-ai')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14161F] hover:bg-[#1C1F2B] border border-white/[0.14] text-[11px] font-medium text-white transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Try the demo</span>
                </button>
              </div>

              {/* Workspace Top Toolbar */}
              <div className="px-4 sm:px-6 h-12 border-b border-white/[0.08] bg-[#050507] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-mono overflow-x-auto">
                  <div className="flex items-center gap-1.5 text-white font-semibold whitespace-nowrap">
                    <Terminal className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>OpsPilot</span>
                  </div>
                  <span className="text-white/20">/</span>
                  <span className="text-[#B4BDC9] whitespace-nowrap">Job_AI</span>
                  <span className="text-white/20">/</span>
                  <span className="text-[#8B95A7] whitespace-nowrap">production</span>

                  <div className="hidden md:flex items-center gap-1 ml-4 border-l border-white/[0.08] pl-4">
                    {[
                      { id: 'canvas', label: 'Canvas' },
                      { id: 'pipelines', label: 'Pipelines' },
                      { id: 'terraform', label: 'Terraform Gate' },
                      { id: 'observability', label: 'Readiness' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveCanvasTab(tab.id)}
                        className={`px-2.5 py-1.5 text-xs font-sans transition-colors border-b-2 ${
                          activeCanvasTab === tab.id
                            ? 'text-white border-[#00F0FF] font-medium'
                            : 'text-[#8B95A7] border-transparent hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-md bg-[#0C0D12] border border-white/[0.08] text-[11px] font-mono text-[#8B95A7]">
                    <Search className="w-3 h-3" />
                    <span>Jump to service...</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-[#14161F] text-[10px] text-[#B4BDC9]">
                      Ctrl K
                    </kbd>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSandboxLaunch('/console/deploy')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create</span>
                  </button>
                </div>
              </div>

              {/* Dotted Architectural Canvas Body */}
              <div
                className="p-5 sm:p-8 min-h-[420px] flex flex-col justify-between gap-6"
                style={{
                  backgroundImage: 'radial-gradient(rgba(255,255,255,0.085) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {activeCanvasTab === 'canvas' && (
                  <>
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 transition-transform duration-150 origin-top"
                      style={{
                        transform: canvasZoom === 90 ? 'scale(0.96)' : 'scale(1)',
                      }}
                    >
                      {CANVAS_NODES.map((node) => {
                        const NodeIcon = node.icon;
                        const active = node.id === selectedNodeId;
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => setSelectedNodeId(node.id)}
                            className={`text-left p-4 rounded-xl border transition-colors duration-150 space-y-3 ${
                              active
                                ? 'bg-[#14161F] border-[#00F0FF]/55'
                                : 'bg-[#0C0D12]/95 border-white/[0.09] hover:border-white/[0.22]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-[#14161F] border border-white/[0.09] flex items-center justify-center flex-shrink-0">
                                <NodeIcon
                                  className={`w-3.5 h-3.5 ${
                                    active ? 'text-[#00F0FF]' : 'text-[#B4BDC9]'
                                  }`}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-display font-semibold text-white truncate">
                                  {node.name}
                                </div>
                                <div className="text-[10px] font-mono text-[#8B95A7] truncate">
                                  {node.kind}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                              <span className="inline-flex items-center gap-1.5 text-[#B4BDC9]">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    node.tone === 'amber' ? 'bg-amber-400' : 'bg-emerald-400'
                                  }`}
                                />
                                {node.status}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-white/[0.07] font-mono text-[10px] text-[#8B95A7] truncate tabular-nums">
                              {node.meta}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Node Diagnostic Strip & Canvas Zoom Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="inline-flex items-center rounded-lg bg-[#0C0D12] border border-white/[0.09] text-[11px] font-mono text-[#8B95A7] overflow-hidden tabular-nums">
                        <button
                          type="button"
                          onClick={() => setCanvasZoom(90)}
                          aria-label="Zoom out preview canvas"
                          className="px-2.5 py-1.5 hover:bg-[#14161F] hover:text-white transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 py-1.5 border-x border-white/[0.08] text-white">
                          {canvasZoom}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setCanvasZoom(100)}
                          aria-label="Reset preview canvas zoom"
                          className="px-2.5 py-1.5 hover:bg-[#14161F] hover:text-white transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex-1 min-w-[220px] max-w-2xl px-3.5 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.09] font-mono text-[11px] text-[#B4BDC9] flex items-center justify-between gap-3 tabular-nums">
                        <span className="truncate">
                          <span className="text-[#00F0FF]">{selectedNode.name}</span> ·{' '}
                          {selectedNode.detail}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSandboxLaunch('/console/projects/job-ai')}
                          className="text-white hover:text-[#00F0FF] whitespace-nowrap flex-shrink-0"
                        >
                          Trace -&gt;
                        </button>
                      </div>

                      <span className="hidden xl:inline font-mono text-[10px] tracking-wider uppercase text-[#8B95A7]">
                        Click node to inspect · Zero fake green badges
                      </span>
                    </div>
                  </>
                )}

                {activeCanvasTab === 'pipelines' && (
                  <div className="space-y-2.5 font-mono text-xs bg-[#0C0D12] p-5 rounded-xl border border-white/[0.09]">
                    {[
                      { stage: 'Run Tests (pytest -v)', detail: '43 tests verified', status: 'passed' },
                      { stage: 'Build Container Image', detail: 'ghcr.io/chirayumarathe/opspilot-backend:v0.1.0', status: 'passed' },
                      { stage: 'Security Scan (Trivy)', detail: 'Trivy v0.77.0 + scan_source tracked', status: 'passed' },
                      { stage: 'Kubernetes Rollout', detail: 'ns/production · 3/3 pods ready', status: 'passed' },
                    ].map((item) => (
                      <div
                        key={item.stage}
                        className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2"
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

                {activeCanvasTab === 'terraform' && (
                  <div className="space-y-4 text-xs bg-[#0C0D12] p-5 rounded-xl border border-white/[0.09]">
                    <div className="p-4 rounded-lg bg-[#050507] border border-white/[0.09] flex flex-wrap items-center justify-between gap-3">
                      <div className="font-mono space-y-1 tabular-nums">
                        <div className="text-white">
                          Plan Diff: <span className="text-emerald-400">+1 add</span> ·{' '}
                          <span className="text-amber-400">~0 change</span> ·{' '}
                          <span className="text-rose-400">-0 destroy</span>
                        </div>
                        <div className="text-[#8B95A7] text-[11px]">
                          {demoApproved
                            ? 'Plan approved by operator. Apply & Destroy unlocked (-out=tfplan).'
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
                    <pre className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.09] font-mono text-[11px] text-[#E2E8F0] overflow-x-auto overscroll-contain">
{`resource "local_file" "job_ai_env" {
  filename = "\${path.module}/job_ai.env"
  content  = "APP_ENV=staging\\nPORT=8000"
}`}
                    </pre>
                  </div>
                )}

                {activeCanvasTab === 'observability' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono bg-[#0C0D12] p-5 rounded-xl border border-white/[0.09]">
                    {[
                      { name: 'Metadata Store', status: 'online', detail: 'SELECT 1 verified' },
                      { name: 'Docker Engine SDK', status: 'offline', detail: 'Attach /var/run/docker.sock' },
                      { name: 'Kubernetes Client', status: 'online', detail: 'kind-opspilot (2 nodes)' },
                      { name: 'Secrets Vault', status: 'online', detail: 'enc:v1 nonce + HMAC tag' },
                    ].map((sub) => (
                      <div
                        key={sub.name}
                        className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.09] flex items-center justify-between gap-2"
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
              </div>
            </div>
          </div>
        </section>

        {/* Ecosystem & Readiness Trust Bar */}
        <section className="py-10 px-4 sm:px-8 border-b border-white/[0.09] bg-[#07080C]">
          <div className="max-w-5xl mx-auto text-center space-y-6">
            <p className="text-xs font-mono text-[#8B95A7]">
              Built for student builders and production platform teams using open-source cloud tooling
            </p>
            <div className="flex flex-wrap justify-center gap-3 items-center text-xs font-mono text-[#B4BDC9]">
              {[
                { label: 'FastAPI · SQLAlchemy', icon: Terminal },
                { label: 'Docker SDK', icon: Box },
                { label: 'Kubernetes', icon: Layers },
                { label: 'Terraform Gate', icon: Binary },
                { label: 'Prometheus · Loki', icon: BarChart2 },
                { label: 'Trivy · enc:v1 Vault', icon: ShieldCheck },
              ].map((tech) => {
                const TechIcon = tech.icon;
                return (
                  <div
                    key={tech.label}
                    className="inline-flex items-center gap-2 py-2 px-3.5 rounded-lg border border-white/[0.08] bg-[#0C0D12] whitespace-nowrap"
                  >
                    <TechIcon className="w-3.5 h-3.5 text-[#8B95A7] flex-shrink-0" />
                    <span>{tech.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Split Section 1: Push code. Trace every stage. */}
        <section className="py-16 lg:py-24 px-4 sm:px-8 border-b border-white/[0.09]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.1]">
                  Push code.
                  <br />
                  Trace every stage.
                </h2>
                <p className="text-sm text-[#B4BDC9] leading-relaxed max-w-lg">
                  Connect repositories with signed HMAC-SHA256 webhooks, dispatch GitHub Actions
                  workflows, inspect real container working-set memory, and correlate Kubernetes
                  rollouts in one project workspace.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2">
                {[
                  {
                    title: 'Signed Webhooks',
                    desc: 'Enforces X-Hub-Signature-256 verification and returns HTTP 401 on invalid payloads.',
                  },
                  {
                    title: 'Docker Working-Set RAM',
                    desc: 'Subtracts cgroup v2 inactive_file / v1 cache pages to match docker stats.',
                  },
                  {
                    title: 'Kubernetes Diagnostics',
                    desc: 'Surfaces CrashLoopBackOff waiting reasons and executes rolling restarts cleanly.',
                  },
                  {
                    title: 'Dual Transport Mode',
                    desc: 'Connect live FastAPI + PostgreSQL or inspect every flow in browser Sandbox Mode.',
                  },
                ].map((item) => (
                  <div key={item.title} className="space-y-1">
                    <div className="text-xs font-display font-semibold text-white">{item.title}</div>
                    <p className="text-xs text-[#8B95A7] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-2.5">
                <div className="text-[11px] font-mono text-[#8B95A7]">Integrated runtime adapters</div>
                <div className="flex flex-wrap gap-2">
                  {[Github, Box, Layers, Binary, BarChart2, Flame, ShieldCheck, Server].map(
                    (StackIcon, idx) => (
                      <div
                        key={idx}
                        className="w-8 h-8 rounded-md bg-[#0C0D12] border border-white/[0.09] flex items-center justify-center text-[#B4BDC9]"
                      >
                        <StackIcon className="w-3.5 h-3.5" />
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Right Interactive Terminal Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-white/[0.11] bg-[#0C0D12] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 font-mono text-xs text-white">
                    <span>Pipeline · job-ai</span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {activeTerminal.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSandboxLaunch('/console/pipelines')}
                    className="px-2.5 py-1 rounded bg-[#050507] border border-white/[0.12] hover:border-white/[0.26] text-[11px] font-mono text-[#B4BDC9] hover:text-white transition-colors"
                  >
                    Open Pipelines
                  </button>
                </div>

                <div className="px-4 pt-3 border-b border-white/[0.08] flex gap-1.5 bg-[#050507]">
                  {Object.entries(PIPELINE_TERMINAL_TABS).map(([key, tab]) => {
                    const active = key === activeTerminalTab;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTerminalTab(key)}
                        className={`px-3 py-1.5 text-xs font-mono rounded-t-md border border-b-0 transition-colors ${
                          active
                            ? 'bg-white text-[#050507] border-white font-semibold'
                            : 'bg-[#0C0D12] text-[#8B95A7] border-white/[0.08] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 bg-[#050507] font-mono text-xs leading-relaxed text-[#B4BDC9] space-y-2 min-h-[210px] tabular-nums">
                  {activeTerminal.lines.map((line) => (
                    <div key={line} className="truncate">
                      {line}
                    </div>
                  ))}
                  <div className="inline-block w-2 h-3.5 bg-white/80 align-middle" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Split Section 2 (Flipped): Interactive 5-Layer Control-Plane Workbench */}
        <section id="workflow" className="py-16 lg:py-24 px-4 sm:px-8 border-b border-white/[0.09] bg-[#07080C]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Interactive 5-Layer Telemetry Panel */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-xl border border-white/[0.11] bg-[#0C0D12] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#B4BDC9]">
                    Control-Plane Trace
                  </span>
                  <div className="inline-flex rounded-md bg-[#050507] border border-white/[0.09] p-0.5">
                    {[
                      { id: 'live', label: 'Healthy Live State' },
                      { id: 'degraded', label: 'Degraded / Offline State' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setWorkbenchMode(mode.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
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

                {/* 5 Clickable Layer Selectors */}
                <div className="p-3 border-b border-white/[0.08] grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-[#050507]">
                  {WORKBENCH_LAYERS.map((layer) => {
                    const LayerIcon = layer.icon;
                    const active = layer.id === activeLayerId;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => setActiveLayerId(layer.id)}
                        className={`px-3 py-2 rounded-lg text-left border transition-colors flex items-center gap-2 ${
                          active
                            ? 'bg-[#14161F] border-[#00F0FF]/50 text-white'
                            : 'bg-[#0C0D12] border-white/[0.07] text-[#8B95A7] hover:text-white'
                        }`}
                      >
                        <LayerIcon
                          className={`w-3.5 h-3.5 flex-shrink-0 ${
                            active ? 'text-[#00F0FF]' : 'text-[#8B95A7]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-display font-semibold truncate">
                            {layer.label}
                          </div>
                          <div className="text-[10px] font-mono text-[#8B95A7] truncate">
                            {layer.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Layer Contract + Response */}
                <div className="p-4 sm:p-5 space-y-3 bg-[#0C0D12]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#00F0FF] break-all">
                      {activeLayer.endpoint}
                    </span>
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

                  <div className="space-y-1">
                    <div className="text-xs font-medium text-white">
                      {activeLayerTelemetry.summary}
                    </div>
                    <div className="text-[11px] text-[#8B95A7]">{activeLayer.rule}</div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-[#8B95A7] pt-1">
                    <span>Response Contract</span>
                    <span>
                      {workbenchMode === 'live' ? 'source: live' : 'honest degraded boundary'}
                    </span>
                  </div>

                  <pre className="p-3.5 rounded-lg bg-[#050507] border border-white/[0.08] font-mono text-[11px] text-[#E2E8F0] overflow-x-auto overscroll-contain leading-relaxed tabular-nums">
                    {activeLayerTelemetry.payload}
                  </pre>
                </div>
              </div>
            </div>

            {/* Right Description Column */}
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.1]">
                  Every layer traced from push to incident audit.
                </h2>
                <p className="text-sm text-[#B4BDC9] leading-relaxed max-w-lg">
                  OpsPilot never fakes healthy telemetry when Prometheus, Loki, Docker, or Kubernetes
                  daemons are offline. Toggle between live and degraded states on the left to inspect
                  real response boundaries.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2">
                {[
                  {
                    title: 'Zero Fake Green Badges',
                    desc: 'Observability DTOs surface explicit live vs. offline states with setup hints.',
                  },
                  {
                    title: 'Viewer & Owner RBAC',
                    desc: 'Enforces read-only viewer isolation and owner checks across all routers.',
                  },
                  {
                    title: 'Single-Slug Drilldown',
                    desc: 'Inspect pipelines, containers, pods, Terraform, and logs under /projects/:slug.',
                  },
                  {
                    title: 'Immutable Audit Trail',
                    desc: 'Webhook rejections, reveals, and infrastructure mutations record request metadata.',
                  },
                ].map((item) => (
                  <div key={item.title} className="space-y-1">
                    <div className="text-xs font-display font-semibold text-white">{item.title}</div>
                    <p className="text-xs text-[#8B95A7] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-mono">
                {[
                  { label: 'Projects Trace', path: '/console/projects/job-ai' },
                  { label: 'Guided Deploy', path: '/console/deploy' },
                  { label: 'Incidents War Room', path: '/console/incidents' },
                ].map((linkItem) => (
                  <button
                    key={linkItem.path}
                    type="button"
                    onClick={() => handleSandboxLaunch(linkItem.path)}
                    className="px-3 py-1.5 rounded-md bg-[#0C0D12] border border-white/[0.11] hover:border-white/[0.26] text-[#B4BDC9] hover:text-white transition-colors"
                  >
                    {linkItem.label} -&gt;
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Split Section 3: Approval-Gated Runtime & Readiness Probes */}
        <section className="py-16 lg:py-24 px-4 sm:px-8 border-b border-white/[0.09]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.1]">
                  Gate Terraform applies.
                  <br />
                  Verify host readiness.
                </h2>
                <p className="text-sm text-[#B4BDC9] leading-relaxed max-w-lg">
                  Every Terraform workspace locks a binary <code className="text-white">-out=tfplan</code>{' '}
                  artifact, requires operator sign-off before Apply or Destroy, and automatically
                  invalidates approvals whenever <code className="text-white">main.tf</code> changes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2">
                {[
                  {
                    title: 'Plan Artifact Locking',
                    desc: 'Applies consume the approved workspace tfplan binary to prevent configuration drift.',
                  },
                  {
                    title: 'Async Probe Matrix',
                    desc: 'Concurrently checks DB, Docker, Kubernetes, Prometheus, Loki, Terraform, and Trivy.',
                  },
                  {
                    title: 'Authenticated enc:v1 Vault',
                    desc: 'Per-record 16-byte nonces with HMAC-SHA256 integrity checks and bulk .env export.',
                  },
                  {
                    title: 'Trivy Source Provenance',
                    desc: 'Distinguishes real trivy_cli execution results from advisory_fallback guidance.',
                  },
                ].map((item) => (
                  <div key={item.title} className="space-y-1">
                    <div className="text-xs font-display font-semibold text-white">{item.title}</div>
                    <p className="text-xs text-[#8B95A7] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => handleSandboxLaunch('/console/infrastructure/terraform')}
                  className="inline-flex items-center gap-2 text-xs font-mono text-white hover:text-[#00F0FF] transition-colors"
                >
                  <span>Inspect Terraform Workspaces in Sandbox</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-white/[0.11] bg-[#0C0D12] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/[0.08] bg-[#14161F] flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-white">Runtime · {activeSandbox.label}</span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A3E635]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A3E635]" />
                    {activeSandbox.status}
                  </span>
                </div>

                <div className="px-4 py-2 border-b border-white/[0.08] bg-[#050507] flex flex-wrap gap-1.5">
                  {Object.entries(RUNTIME_SANDBOX_TABS).map(([key, tab]) => {
                    const active = key === activeSandboxTab;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveSandboxTab(key)}
                        className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                          active
                            ? 'bg-[#14161F] text-[#00F0FF] border border-[#00F0FF]/45'
                            : 'text-[#8B95A7] hover:text-white border border-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 bg-[#050507] font-mono text-xs text-[#B4BDC9] space-y-2 min-h-[180px] tabular-nums">
                  {activeSandbox.lines.map((line) => (
                    <div
                      key={line}
                      className={
                        line.startsWith('✕')
                          ? 'text-amber-300'
                          : line.startsWith('✓')
                            ? 'text-emerald-300'
                            : 'text-white'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] border-t border-white/[0.08] bg-[#0C0D12]">
                  {activeSandbox.stats.map((stat) => (
                    <div key={stat.label} className="p-3.5 space-y-1 tabular-nums">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#8B95A7]">
                        {stat.label}
                      </div>
                      <div className="font-mono text-xs font-semibold text-white truncate">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Vertical Split Code Contract Explorer (Image 6 Pattern) */}
        <section id="features" className="py-16 lg:py-24 px-4 sm:px-8 border-b border-white/[0.09] bg-[#07080C]">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  Typed REST contracts. Open by default.
                </h2>
                <p className="text-sm text-[#B4BDC9] leading-relaxed">
                  Everything in the OpsPilot console maps cleanly to documented FastAPI Pydantic v2
                  endpoints, Alembic migrations, and MIT-licensed Docker Compose manifests.
                </p>
              </div>
              <a
                href="https://github.com/ChirayuMarathe/Ops_Pilots"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.12] hover:border-white/[0.26] text-xs font-medium text-white transition-colors self-start md:self-auto"
              >
                <span>View on GitHub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.09] rounded-xl overflow-hidden bg-[#050507] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.09]">
              <div className="lg:col-span-5 divide-y divide-white/[0.08]">
                {CONTRACT_TABS.map((item) => {
                  const selected = item.id === activeContractId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveContractId(item.id)}
                      className={`w-full text-left p-5 transition-colors relative ${
                        selected
                          ? 'bg-[#0C0D12] text-white'
                          : 'bg-[#050507] text-[#B4BDC9] hover:bg-[#0C0D12]/60'
                      }`}
                    >
                      <div className="font-display text-sm font-semibold text-white">
                        {item.title}
                      </div>
                      <p className="text-xs text-[#8B95A7] mt-1 leading-relaxed">{item.subtitle}</p>
                      {selected && (
                        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#00F0FF]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between bg-[#090A0E]">
                <div>
                  <div className="px-5 py-3 border-b border-white/[0.08] bg-[#0C0D12] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#8B95A7]">
                    <span className="text-white">{activeContract.filename}</span>
                    <span>Pydantic v2 Schema</span>
                  </div>

                  <div className="p-5 font-mono text-xs leading-relaxed overflow-x-auto overscroll-contain tabular-nums">
                    {activeContract.codeLines.map((line, index) => (
                      <div key={`${activeContract.id}-${index}`} className="flex gap-5">
                        <span className="w-5 text-right text-[#8B95A7]/50 select-none flex-shrink-0">
                          {index + 1}
                        </span>
                        <span className="text-[#E2E8F0] whitespace-pre">{line}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#0C0D12] font-mono text-xs text-[#00F0FF] flex items-center gap-2 overflow-x-auto">
                  <span className="text-[#8B95A7] select-none">$</span>
                  <span className="truncate">{activeContract.command}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Card Real-Time Telemetry Showcase (Image 7 Pattern) */}
        <section id="telemetry" className="py-16 lg:py-24 px-4 sm:px-8 border-b border-white/[0.09]">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                See what every container is doing.
              </h2>
              <p className="text-sm text-[#B4BDC9] leading-relaxed">
                Real-time CPU, working-set memory, and Loki error streams per project—paired with SRE
                alerts when latency or pod restarts cross your thresholds.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* CPU Area Spark Card */}
              <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] p-5 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-xs text-[#8B95A7]">
                      <Cpu className="w-3.5 h-3.5 text-[#00F0FF]" />
                      <span>CPU</span>
                      <span className="text-[10px] text-emerald-300">· LIVE</span>
                    </div>
                    <div className="font-mono text-[11px] text-[#8B95A7]">job-ai-api</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-display text-xl font-bold text-white">45.8%</div>
                    <div className="font-mono text-[10px] text-[#8B95A7]">avg 24.3% · 2 vCPU</div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <svg
                    viewBox="0 0 320 110"
                    className="w-full h-28 overflow-visible"
                    aria-label="CPU utilization time series"
                  >
                    <defs>
                      <linearGradient id="cpuAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#00F0FF" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="25" x2="295" y2="25" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <line x1="0" y1="58" x2="295" y2="58" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <line x1="0" y1="90" x2="295" y2="90" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <text x="300" y="28" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">75%</text>
                    <text x="300" y="61" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">50%</text>
                    <text x="300" y="93" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">25%</text>
                    <path
                      d="M0,74 L32,68 L64,79 L96,76 L128,83 L160,64 L192,70 L224,52 L256,68 L292,50 L292,102 L0,102 Z"
                      fill="url(#cpuAreaGrad)"
                    />
                    <path
                      d="M0,74 L32,68 L64,79 L96,76 L128,83 L160,64 L192,70 L224,52 L256,68 L292,50"
                      fill="none"
                      stroke="#00F0FF"
                      strokeWidth="1.75"
                    />
                    <circle cx="292" cy="50" r="3.5" fill="#00F0FF" />
                  </svg>
                  <div className="flex justify-between font-mono text-[10px] text-[#8B95A7] tabular-nums pr-6">
                    <span>60s</span>
                    <span>30s</span>
                    <span>now</span>
                  </div>
                </div>
              </div>

              {/* Memory Working-Set Card */}
              <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] p-5 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-xs text-[#8B95A7]">
                      <HardDrive className="w-3.5 h-3.5 text-[#A3E635]" />
                      <span>Working-Set RAM</span>
                      <span className="text-[10px] text-emerald-300">· LIVE</span>
                    </div>
                    <div className="font-mono text-[11px] text-[#8B95A7]">job-ai-api</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-display text-xl font-bold text-white">184 MB</div>
                    <div className="font-mono text-[10px] text-[#8B95A7]">of 512 MB · 36%</div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <svg
                    viewBox="0 0 320 110"
                    className="w-full h-28 overflow-visible"
                    aria-label="Working-set memory utilization time series"
                  >
                    <defs>
                      <linearGradient id="memAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#A3E635" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#A3E635" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="25" x2="295" y2="25" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <line x1="0" y1="58" x2="295" y2="58" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <line x1="0" y1="90" x2="295" y2="90" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                    <text x="300" y="28" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">512M</text>
                    <text x="300" y="61" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">256M</text>
                    <text x="300" y="93" fill="#8B95A7" fontSize="9" fontFamily="JetBrains Mono">128M</text>
                    <path
                      d="M0,48 L36,64 L72,62 L108,59 L144,57 L180,55 L216,52 L252,55 L292,56 L292,102 L0,102 Z"
                      fill="url(#memAreaGrad)"
                    />
                    <path
                      d="M0,48 L36,64 L72,62 L108,59 L144,57 L180,55 L216,52 L252,55 L292,56"
                      fill="none"
                      stroke="#A3E635"
                      strokeWidth="1.75"
                    />
                    <circle cx="292" cy="56" r="3.5" fill="#A3E635" />
                  </svg>
                  <div className="flex justify-between font-mono text-[10px] text-[#8B95A7] tabular-nums pr-6">
                    <span>60s</span>
                    <span>30s</span>
                    <span>now</span>
                  </div>
                </div>
              </div>

              {/* Alerts & Correlation Card */}
              <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs text-white font-medium">
                    <Activity className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>Alerts · War Room</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#8B95A7] tracking-wider uppercase">
                    PROMQL · LOKI · AUDIT
                  </span>
                </div>

                <div className="space-y-2.5 font-mono text-xs">
                  {[
                    { dot: 'bg-amber-400', label: 'job-ai · p95 latency > 250ms', age: 'now' },
                    { dot: 'bg-emerald-400', label: 'postgres · SELECT 1 healthy', age: '2m' },
                    { dot: 'bg-rose-400', label: 'worker-4f11c · CrashLoopBackOff', age: '9m' },
                  ].map((alertRow) => (
                    <div
                      key={alertRow.label}
                      className="px-3.5 py-2.5 rounded-lg bg-[#050507] border border-white/[0.08] flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2 text-white truncate">
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${alertRow.dot}`} />
                        <span className="truncate">{alertRow.label}</span>
                      </span>
                      <span className="text-[11px] text-[#8B95A7] tabular-nums flex-shrink-0">
                        {alertRow.age}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architectural Comparison & Quickstart Band */}
        <section id="comparison" className="py-16 lg:py-20 px-4 sm:px-8 border-b border-white/[0.09] bg-[#07080C]">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Where OpsPilot fits beside Coolify &amp; Dokploy
                </h2>
                <p className="text-xs sm:text-sm text-[#B4BDC9] leading-relaxed">
                  Coolify and Dokploy excel at VPS PaaS hosting with Traefik SSL. OpsPilot brings
                  cross-layer trace visibility to Kubernetes clusters, approval-gated Terraform
                  workspaces, and SRE observability correlation.
                </p>

                <div id="quickstart" className="pt-3 space-y-2.5">
                  <CopyBar command="git clone https://github.com/ChirayuMarathe/Ops_Pilots.git" />
                  <CopyBar command="docker compose -f docker-compose.ghcr.yml up -d" />
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.09] bg-[#14161F] font-mono text-[10px] uppercase tracking-wider text-[#8B95A7]">
                        <th className="py-3 px-4">Layer</th>
                        <th className="py-3 px-4">Self-Hosted PaaS</th>
                        <th className="py-3 px-4 text-white">OpsPilot IDP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {ARCHITECTURE_DIFF.map((row) => (
                        <tr key={row.layer} className="hover:bg-[#14161F]/60 transition-colors">
                          <td className="py-3.5 px-4 font-display font-semibold text-white whitespace-nowrap">
                            {row.layer}
                          </td>
                          <td className="py-3.5 px-4 text-[#8B95A7] leading-relaxed">{row.paas}</td>
                          <td className="py-3.5 px-4 text-[#E2E8F0] leading-relaxed">
                            {row.opspilot}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Atmospheric CTA + Subtle Dotted Wordmark (Image 8 Pattern) */}
        <section className="pt-20 pb-12 px-4 sm:px-8 border-b border-white/[0.09] overflow-hidden">
          <div className="max-w-3xl mx-auto text-center space-y-5 relative z-10">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.06]">
              Own Your Control Plane with OpsPilot
            </h2>
            <p className="text-sm text-[#B4BDC9] max-w-xl mx-auto leading-relaxed">
              Test every dashboard, Kubernetes workload, Terraform approval gate, and vault reveal in
              the browser sandbox—or pull the v0.1.0 GHCR containers onto your own cluster.
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSandboxLaunch('/console')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
              >
                <span>Open Live Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="https://github.com/ChirayuMarathe/Ops_Pilots/releases/tag/v0.1.0"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.14] hover:border-white/[0.28] text-white text-xs font-medium transition-colors"
              >
                <span>Release v0.1.0</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Subtle SVG Dot-Matrix Wordmark Motif */}
          <div
            aria-hidden="true"
            className="mt-10 select-none pointer-events-none max-w-5xl mx-auto overflow-hidden"
          >
            <svg viewBox="0 0 900 165" className="w-full h-auto opacity-45">
              <defs>
                <pattern
                  id="opspilotDotWordmark"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="1.25" fill="rgba(255,255,255,0.5)" />
                </pattern>
              </defs>
              <text
                x="50%"
                y="138"
                textAnchor="middle"
                fontFamily="Archivo, IBM Plex Sans, sans-serif"
                fontWeight="700"
                fontSize="148"
                letterSpacing="-5"
                fill="url(#opspilotDotWordmark)"
              >
                OpsPilot
              </text>
            </svg>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="py-8 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8B95A7]">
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
              <a
                href="https://ops-pilots-anuz.vercel.app/api/v1/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                API Docs
              </a>
              <Link to="/login" className="hover:text-white transition-colors">
                Sign In
              </Link>
              <a
                href="https://github.com/ChirayuMarathe/Ops_Pilots/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                Good First Issues
              </a>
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
    </div>
  );
};
