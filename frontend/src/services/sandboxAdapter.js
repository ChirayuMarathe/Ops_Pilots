const SANDBOX_STORAGE_KEY = 'opspilot_sandbox_state_v1';

const DEMO_USER = {
  id: 'demo-user-001',
  email: 'demo@opspilot.dev',
  username: 'demo_operator',
  full_name: 'OpsPilot Sandbox Operator',
  role: 'admin',
  is_active: true,
  is_superuser: true,
  created_at: '2026-11-01T08:00:00Z',
};

function nowIso() {
  return new Date().toISOString();
}

function createInitialState() {
  return {
    githubConnected: true,
    projects: [
      {
        id: 'proj-job-ai',
        name: 'Job_AI',
        slug: 'job-ai',
        description: 'AI-powered job matching & resume optimization microservice (Sandbox Demo).',
        repository_url: 'https://github.com/ChirayuMarathe/Job_AI',
        default_branch: 'main',
        owner_id: DEMO_USER.id,
        status: 'active',
        created_at: '2026-11-01T09:15:00Z',
        updated_at: '2026-11-01T09:15:00Z',
      },
      {
        id: 'proj-payment-api',
        name: 'payment-gateway',
        slug: 'payment-gateway',
        description: 'Idempotent checkout webhook processor deployed via Kubernetes.',
        repository_url: 'https://github.com/ChirayuMarathe/Ops_Pilots',
        default_branch: 'main',
        owner_id: DEMO_USER.id,
        status: 'active',
        created_at: '2026-10-31T14:20:00Z',
        updated_at: '2026-10-31T14:20:00Z',
      },
    ],
    pipelines: [
      {
        id: 'pipe-job-ai',
        project_id: 'proj-job-ai',
        name: 'Job_AI Build & Deploy',
        workflow_file: '.github/workflows/deploy.yml',
        workflow_id: 'wf-101',
        trigger_type: 'push',
        is_active: true,
        created_at: '2026-11-01T09:20:00Z',
      },
    ],
    pipelineRuns: [
      {
        id: 'run-42',
        pipeline_id: 'pipe-job-ai',
        github_run_id: 'gh-9942',
        run_number: 42,
        status: 'completed',
        conclusion: 'success',
        commit_hash: '8f3a1c2',
        commit_message: 'feat: tune inference worker batching',
        branch: 'main',
        triggered_by: 'demo_operator',
        html_url: 'https://github.com/ChirayuMarathe/Job_AI/actions',
        duration_seconds: 48,
        started_at: '2026-11-01T10:10:00Z',
        completed_at: '2026-11-01T10:10:48Z',
        stages_data: [
          { name: 'Run Tests', status: 'completed', conclusion: 'success', steps: [{ name: 'pytest -v', status: 'completed', conclusion: 'success' }] },
          { name: 'Build Docker Image', status: 'completed', conclusion: 'success', steps: [{ name: 'docker buildx build', status: 'completed', conclusion: 'success' }] },
          { name: 'Security Scan (Trivy)', status: 'completed', conclusion: 'success', steps: [{ name: 'trivy image --severity HIGH,CRITICAL', status: 'completed', conclusion: 'success' }] },
          { name: 'Deploy to Kubernetes', status: 'completed', conclusion: 'success', steps: [{ name: 'kubectl rollout status', status: 'completed', conclusion: 'success' }] },
          { name: 'Verify Deployment', status: 'completed', conclusion: 'success', steps: [{ name: 'GET /health -> 200', status: 'completed', conclusion: 'success' }] },
        ],
      },
    ],
    containers: [
      {
        id: 'c1234567890abcdef',
        short_id: 'c1234567',
        name: 'job-ai-api',
        image: 'opspilot/job-ai',
        image_tag: 'opspilot/job-ai:latest',
        status: 'running',
        state: 'running',
        created_at: '2026-11-01T09:00:00Z',
        ports: { '8000/tcp': [{ HostIp: '0.0.0.0', HostPort: '8000' }] },
        restart_count: 0,
      },
      {
        id: 'd9876543210fedcba',
        short_id: 'd9876543',
        name: 'opspilot-postgres',
        image: 'postgres',
        image_tag: 'postgres:16-alpine',
        status: 'running',
        state: 'running',
        created_at: '2026-11-01T08:50:00Z',
        ports: { '5432/tcp': [{ HostIp: '0.0.0.0', HostPort: '5432' }] },
        restart_count: 0,
      },
    ],
    deployments: [
      {
        name: 'job-ai-deployment',
        namespace: 'production',
        replicas: 3,
        ready_replicas: 3,
        up_to_date_replicas: 3,
        available_replicas: 3,
        images: ['ghcr.io/opspilot/job-ai:v1.4.0'],
        created_at: '2026-11-01T09:30:00Z',
      },
    ],
    pods: [
      {
        name: 'job-ai-deployment-7b89f899-9q2kx',
        namespace: 'production',
        phase: 'Running',
        status: 'Running',
        ready_containers: '1/1',
        restarts: 0,
        ip: '10.244.0.18',
        node: 'kind-control-plane',
        created_at: '2026-11-01T09:30:00Z',
        images: ['ghcr.io/opspilot/job-ai:v1.4.0'],
      },
    ],
    workspaces: [
      {
        id: 'ws-local-demo',
        name: 'Job_AI Staging Stack',
        slug: 'job-ai-staging',
        description: 'Sandbox IaC workspace demonstrating plan diff and HTTP 403 approval gate.',
        owner_id: DEMO_USER.id,
        status: 'planned',
        main_tf: 'resource "local_file" "job_ai_env" {\n  filename = "${path.module}/job_ai.env"\n  content  = "APP_ENV=staging\\nPORT=8000\\n"\n}\n',
        variables_tf: '',
        last_plan_output: 'Terraform will perform the following actions:\n  + resource "local_file" "job_ai_env"\n\nPlan: 1 to add, 0 to change, 0 to destroy.',
        resources_to_add: 1,
        resources_to_change: 0,
        resources_to_destroy: 0,
        requires_approval: true,
        is_approved: false,
        approved_by: null,
        created_at: '2026-11-01T09:40:00Z',
        updated_at: '2026-11-01T09:45:00Z',
      },
    ],
    tfRuns: [],
    incidents: [
      {
        id: 'inc-demo-1',
        title: '[SANDBOX] Elevated p95 Inference Latency on job-ai',
        service_name: 'job-ai',
        severity: 'medium',
        status: 'investigating',
        detected_at: '2026-11-01T10:25:00Z',
        resolved_at: null,
        description: 'Demonstration incident correlated with sample golden signals.',
        root_cause: 'Model warmup queue contention under burst load',
        resolution_notes: '',
        assigned_to: 'demo_operator',
        evidence_metrics: JSON.stringify({ telemetry_source: 'sandbox_demo', service_error_rate: 0.12, cpu_utilization_percent: 67.4 }),
        evidence_logs: JSON.stringify([{ timestamp: '2026-11-01T10:24:58Z', level: 'WARNING', line: '[SANDBOX] Worker pool utilization crossed 80% on job-ai-api' }]),
      },
    ],
    alerts: [
      {
        id: 'alert-demo-1',
        name: 'Job_AI 5xx Spike',
        metric_name: 'sum(rate(http_requests_total{status=~"5.."}[5m]))',
        condition: 'gt',
        threshold: '5.0',
        duration: '2m',
        severity: 'critical',
        is_enabled: true,
      },
    ],
    secrets: [
      {
        id: 'sec-demo-1',
        name: 'OpenAI Inference API Key',
        key: 'JOB_AI_LLM_KEY',
        raw_value: 'sk-demo-sandbox-key-9821',
        environment: 'production',
        description: 'Demo masked credential (Sandbox)',
        provider: 'local',
        created_by: 'demo_operator',
        created_at: '2026-11-01T09:00:00Z',
        updated_at: '2026-11-01T09:00:00Z',
      },
    ],
    scans: [
      {
        id: 'scan-demo-1',
        image_name: 'opspilot/job-ai:latest',
        status: 'completed',
        scan_source: 'sandbox_demo',
        critical_count: 0,
        high_count: 1,
        medium_count: 1,
        low_count: 1,
        scanned_at: '2026-11-01T09:50:00Z',
        findings: [
          { vulnerability_id: 'CVE-2024-0727', pkg_name: 'openssl', installed_version: '3.0.11', fixed_version: '3.0.13', severity: 'HIGH', title: 'NULL pointer dereference in PKCS12 parsing', description: 'Sandbox demonstration CVE finding.' },
          { vulnerability_id: 'CVE-2023-45853', pkg_name: 'zlib', installed_version: '1.2.13', fixed_version: '1.3.0', severity: 'MEDIUM', title: 'Integer overflow in MiniZip', description: 'Sandbox demonstration CVE finding.' },
        ],
      },
    ],
    auditLogs: [
      {
        id: 'audit-demo-1',
        user_id: DEMO_USER.id,
        username: DEMO_USER.username,
        action: 'SANDBOX_SESSION_STARTED',
        resource_type: 'Session',
        resource_id: DEMO_USER.id,
        details: 'Initialized Vercel-safe Sandbox Demo session with simulated telemetry.',
        ip_address: 'sandbox',
        created_at: nowIso(),
      },
    ],
  };
}

function loadState() {
  try {
    const raw = sessionStorage.getItem(SANDBOX_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Fallback to clean state
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    sessionStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function addAudit(state, action, resourceType, resourceId, details) {
  state.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    user_id: DEMO_USER.id,
    username: DEMO_USER.username,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    details,
    ip_address: 'sandbox',
    created_at: nowIso(),
  });
}

function httpError(status, detail) {
  const err = new Error(detail);
  err.response = { status, data: { detail } };
  return Promise.reject(err);
}

function ok(data) {
  return Promise.resolve({ data, status: 200 });
}

export function resetSandboxState() {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

export async function handleSandboxRequest(method, url, body = null) {
  const upper = method.toUpperCase();
  const [rawPath, queryStr = ''] = String(url).split('?');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const query = new URLSearchParams(queryStr);
  const state = loadState();

  // Auth
  if (path === '/auth/me' && upper === 'GET') {
    return ok(DEMO_USER);
  }
  if (path === '/auth/login' && upper === 'POST') {
    return ok({ access_token: 'sandbox-demo-jwt-token', token_type: 'bearer' });
  }
  if (path === '/health' && upper === 'GET') {
    return ok({ status: 'sandbox_demo', app_name: 'OpsPilot', version: '0.1.0', environment: 'sandbox', database: 'in-memory' });
  }

  // Dashboard
  if (path === '/dashboard/summary' && upper === 'GET') {
    return ok({
      total_projects: state.projects.length,
      active_deployments: state.deployments.length,
      healthy_services: state.deployments.filter((d) => d.ready_replicas > 0).length,
      failed_deployments: 0,
      infrastructure_status: 'sandbox_demo',
      recent_incidents: state.incidents.filter((i) => i.status === 'open' || i.status === 'investigating').length,
    });
  }
  if (path === '/dashboard/subsystems' && upper === 'GET') {
    return ok({
      checked_at: nowIso(),
      overall_status: 'degraded',
      online_count: 2,
      total_count: 7,
      subsystems: [
        {
          id: 'database',
          name: 'Metadata Store (Sandbox)',
          status: 'online',
          detail: 'Browser sessionStorage state active (Sandbox Demo mode).',
          setup_hint: null,
        },
        {
          id: 'docker_engine',
          name: 'Docker Engine SDK',
          status: 'offline',
          detail: 'Host Docker daemon not attached in Vercel browser sandbox.',
          setup_hint: 'Run the backend locally via docker compose up to manage live containers.',
        },
        {
          id: 'kubernetes',
          name: 'Kubernetes Control Plane',
          status: 'offline',
          detail: 'Simulated kind-control-plane workload data in Sandbox Demo.',
          setup_hint: 'Connect VITE_API_URL to a self-hosted backend with ~/.kube/config.',
        },
        {
          id: 'prometheus',
          name: 'Prometheus (PromQL)',
          status: 'offline',
          detail: 'PromQL time-series disabled in static sandbox mode.',
          setup_hint: 'Start Prometheus locally and configure PROMETHEUS_URL.',
        },
        {
          id: 'loki',
          name: 'Grafana Loki (LogQL)',
          status: 'offline',
          detail: 'LogQL stream aggregation disabled in static sandbox mode.',
          setup_hint: 'Start Loki locally and configure LOKI_URL.',
        },
        {
          id: 'terraform',
          name: 'Terraform CLI Sandbox',
          status: 'online',
          detail: 'Interactive simulated plan & HTTP 403 approval gate ready.',
          setup_hint: null,
        },
        {
          id: 'trivy',
          name: 'Trivy CVE Scanner',
          status: 'missing',
          detail: 'Using curated Sandbox advisory findings preview.',
          setup_hint: 'Self-host backend with Aqua Security Trivy CLI for live scans.',
        },
      ],
    });
  }
  if (path === '/dashboard/activity' && upper === 'GET') {
    const limit = Number(query.get('limit') || 10);
    return ok(
      state.auditLogs.slice(0, limit).map((l) => ({
        id: l.id,
        action: l.action,
        resource_type: l.resource_type,
        resource_id: l.resource_id,
        details: l.details,
        timestamp: l.created_at,
        user_name: l.username,
      }))
    );
  }

  // Projects
  if (path === '/projects' && upper === 'GET') {
    return ok(state.projects);
  }
  if (path === '/projects' && upper === 'POST') {
    const slug = (body?.slug || body?.name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
    if (state.projects.some((p) => p.slug === slug)) {
      return httpError(400, `A project with slug '${slug}' already exists.`);
    }
    const created = {
      id: `proj-${Date.now()}`,
      name: body.name,
      slug,
      description: body.description || null,
      repository_url: body.repository_url || null,
      default_branch: body.default_branch || 'main',
      owner_id: DEMO_USER.id,
      status: 'active',
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    state.projects.unshift(created);
    addAudit(state, 'PROJECT_CREATE', 'Project', created.id, `[SANDBOX] Project '${created.name}' created.`);
    saveState(state);
    return ok(created);
  }
  if (path.startsWith('/projects/') && upper === 'GET') {
    const idOrSlug = path.split('/')[2];
    const found = state.projects.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    return found ? ok(found) : httpError(404, 'Project not found.');
  }
  if (path.startsWith('/projects/') && upper === 'DELETE') {
    const id = path.split('/')[2];
    state.projects = state.projects.filter((p) => p.id !== id);
    addAudit(state, 'PROJECT_DELETE', 'Project', id, `[SANDBOX] Project deleted.`);
    saveState(state);
    return ok(null);
  }

  // Pipelines
  if (path === '/pipelines' && upper === 'GET') {
    const pid = query.get('project_id');
    return ok(pid ? state.pipelines.filter((p) => p.project_id === pid) : state.pipelines);
  }
  if (path === '/pipelines' && upper === 'POST') {
    const pipe = { id: `pipe-${Date.now()}`, ...body, created_at: nowIso() };
    state.pipelines.unshift(pipe);
    addAudit(state, 'PIPELINE_CREATE', 'Pipeline', pipe.id, `[SANDBOX] Pipeline '${pipe.name}' registered.`);
    saveState(state);
    return ok(pipe);
  }
  if (path.endsWith('/runs') && path.startsWith('/pipelines/') && upper === 'GET') {
    const pid = path.split('/')[2];
    return ok(state.pipelineRuns.filter((r) => r.pipeline_id === pid));
  }
  if (path.endsWith('/trigger') && path.startsWith('/pipelines/') && upper === 'POST') {
    const pid = path.split('/')[2];
    const nextNum = (state.pipelineRuns[0]?.run_number || 42) + 1;
    const run = {
      id: `run-${Date.now()}`,
      pipeline_id: pid,
      github_run_id: `gh-${Date.now()}`,
      run_number: nextNum,
      status: 'completed',
      conclusion: 'success',
      commit_hash: Math.random().toString(16).slice(2, 9),
      commit_message: 'chore: sandbox simulated dispatch',
      branch: body?.branch || 'main',
      triggered_by: DEMO_USER.username,
      duration_seconds: 32,
      started_at: nowIso(),
      completed_at: nowIso(),
      stages_data: state.pipelineRuns[0]?.stages_data || [],
    };
    state.pipelineRuns.unshift(run);
    addAudit(state, 'PIPELINE_TRIGGER', 'PipelineRun', run.id, `[SANDBOX] Triggered pipeline run #${nextNum}.`);
    saveState(state);
    return ok(run);
  }
  if (path.startsWith('/pipelines/') && upper === 'GET') {
    const pid = path.split('/')[2];
    const found = state.pipelines.find((p) => p.id === pid);
    return found ? ok(found) : httpError(404, 'Pipeline not found.');
  }

  // GitHub
  if (path === '/github/status' && upper === 'GET') {
    return ok(
      state.githubConnected
        ? { is_connected: true, login: 'opspilot-demo', avatar_url: '', scopes: ['repo', 'workflow'], status: 'connected' }
        : { is_connected: false, status: 'disconnected' }
    );
  }
  if (path === '/github/connect' && upper === 'POST') {
    state.githubConnected = true;
    addAudit(state, 'GITHUB_CONNECTED', 'Integration', 'gh-demo', '[SANDBOX] Connected demonstration GitHub account.');
    saveState(state);
    return ok({ is_connected: true, login: 'opspilot-demo', avatar_url: '', scopes: ['repo', 'workflow'], status: 'connected' });
  }
  if (path === '/github/disconnect' && upper === 'DELETE') {
    state.githubConnected = false;
    saveState(state);
    return ok(null);
  }

  // Docker
  if (path === '/docker/status') {
    return ok({
      is_available: true,
      server_version: '27.3.1 (Sandbox Demo)',
      operating_system: 'Sandbox Linux Container Runtime',
      containers_total: state.containers.length,
      containers_running: state.containers.filter((c) => c.status === 'running').length,
      containers_paused: 0,
      containers_stopped: state.containers.filter((c) => c.status !== 'running').length,
      images_total: 2,
    });
  }
  if (path === '/docker/containers') return ok(state.containers);
  if (path === '/docker/images') {
    return ok([
      { id: 'img-1', short_id: 'sha256:88a1', repository: 'opspilot/job-ai', tag: 'latest', size_mb: 214.6, created_at: '2026-11-01T08:00:00Z' },
      { id: 'img-2', short_id: 'sha256:92c4', repository: 'postgres', tag: '16-alpine', size_mb: 89.2, created_at: '2026-10-30T10:00:00Z' },
    ]);
  }
  if (path.endsWith('/logs') && path.startsWith('/docker/containers/')) {
    const cid = path.split('/')[3];
    return ok({ container_id: cid, tail: 200, logs: `[SANDBOX LOG STREAM] ${nowIso()} INFO Listening on 0.0.0.0:8000\n[SANDBOX LOG STREAM] ${nowIso()} INFO Healthcheck 200 OK` });
  }
  if (path.endsWith('/stats') && path.startsWith('/docker/containers/')) {
    const cid = path.split('/')[3];
    return ok({ container_id: cid, cpu_percent: 4.18, memory_usage_mb: 184.2, memory_limit_mb: 2048.0, memory_percent: 8.99, pids: 14 });
  }
  if (path.endsWith('/action') && path.startsWith('/docker/containers/') && upper === 'POST') {
    const cid = path.split('/')[3];
    const target = state.containers.find((c) => c.id === cid);
    if (target) {
      target.status = body.action === 'stop' ? 'exited' : 'running';
      target.state = target.status;
      addAudit(state, `CONTAINER_${body.action.toUpperCase()}`, 'Container', cid, `[SANDBOX] Container '${target.name}' executed '${body.action}'.`);
      saveState(state);
    }
    return ok({ container_id: cid, name: target?.name || cid, action: body.action, new_status: target?.status || 'running' });
  }
  if (path.startsWith('/docker/containers/')) {
    const cid = path.split('/')[3];
    const target = state.containers.find((c) => c.id === cid) || state.containers[0];
    return ok({ ...target, command: 'uvicorn app.main:app --host 0.0.0.0', ip_address: '172.18.0.4', env_vars: ['ENVIRONMENT=sandbox', 'SECRET_KEY=********'], mounts: [] });
  }

  // Kubernetes
  if (path === '/kubernetes/cluster') {
    return ok({
      is_connected: true,
      cluster_name: 'kind-opspilot-sandbox',
      server_version: 'v1.30',
      node_count: 1,
      status: 'healthy',
      nodes: [{ name: 'kind-control-plane', status: 'Ready', roles: ['control-plane'], version: 'v1.30.0', os_image: 'Ubuntu 22.04', cpu_capacity: '4', memory_capacity: '8Gi' }],
    });
  }
  if (path === '/kubernetes/namespaces') return ok([{ name: 'production', status: 'Active', created_at: '2026-10-31T00:00:00Z' }]);
  if (path === '/kubernetes/deployments') return ok(state.deployments);
  if (path === '/kubernetes/pods') return ok(state.pods);
  if (path === '/kubernetes/services') return ok([{ name: 'job-ai-svc', namespace: 'production', service_type: 'ClusterIP', cluster_ip: '10.96.42.10', ports: ['8000/TCP'] }]);
  if (path === '/kubernetes/events') return ok([{ event_type: 'Normal', reason: 'ScaledUpReplicaSet', message: 'Sandbox cluster nominal', involved_object: 'Deployment/job-ai-deployment', timestamp: nowIso() }]);
  if (path.includes('/scale') && upper === 'POST') {
    state.deployments[0].replicas = Number(body.replicas);
    state.deployments[0].ready_replicas = Number(body.replicas);
    addAudit(state, 'K8S_DEPLOYMENT_SCALE', 'Deployment', 'production/job-ai-deployment', `[SANDBOX] Scaled to ${body.replicas} replicas.`);
    saveState(state);
    return ok({ name: 'job-ai-deployment', namespace: 'production', new_replicas: Number(body.replicas) });
  }
  if (path.includes('/restart') && upper === 'POST') {
    addAudit(state, 'K8S_DEPLOYMENT_RESTART', 'Deployment', 'production/job-ai-deployment', '[SANDBOX] Rolling restart triggered.');
    saveState(state);
    return ok({ name: 'job-ai-deployment', namespace: 'production', action: 'rolling_restart', restarted_at: nowIso() });
  }

  // Monitoring & Logs
  if (path === '/monitoring/status') {
    return ok({
      prometheus: { status: 'sandbox_demo', url: 'http://localhost:9090' },
      loki: { status: 'sandbox_demo', url: 'http://localhost:3100' },
      grafana: { status: 'sandbox_demo', url: 'http://localhost:3001' },
    });
  }
  if (path === '/monitoring/overview') {
    return ok({
      is_prometheus_online: true,
      is_loki_online: true,
      prometheus_url: 'http://localhost:9090',
      loki_url: 'http://localhost:3100',
      grafana_url: 'http://localhost:3001',
      cpu_usage_percent: 18.4,
      memory_usage_percent: 46.2,
      request_rate_rps: 142.8,
      error_rate_percent: 0.02,
      p95_latency_ms: 31.4,
      container_restarts: 0,
    });
  }
  if (path === '/monitoring/query' && upper === 'POST') {
    return ok({
      query: body.query,
      result_type: 'vector',
      source: 'sandbox_demo',
      series: [{ labels: { service: 'job-ai', mode: 'sandbox' }, values: [{ timestamp: Math.floor(Date.now() / 1000), value: 142.8 }] }],
    });
  }
  if (path === '/monitoring/query_range' && upper === 'POST') {
    const start = Number(body?.start || Math.floor(Date.now() / 1000) - 3600);
    const end = Number(body?.end || Math.floor(Date.now() / 1000));
    const count = 20;
    const interval = Math.max(15, Math.floor((end - start) / count));
    const points = Array.from({ length: count }, (_, idx) => {
      const ts = start + idx * interval;
      const base = body?.query?.includes('5..') ? 0.45 : body?.query?.includes('node_cpu') ? 22 : 140;
      const wave = Math.sin(idx * 0.6) * (base * 0.14) + Math.cos(idx * 0.25) * (base * 0.06);
      return { timestamp: ts, value: Number(Math.max(0, base + wave).toFixed(2)) };
    });
    return ok({
      query: body.query,
      result_type: 'matrix',
      source: 'sandbox_demo',
      series: [{ labels: { service: 'job-ai', mode: 'sandbox_demo' }, values: points }],
    });
  }
  if (path === '/monitoring/grafana') {
    return ok({
      is_connected: true,
      url: 'http://localhost:3001',
      dashboards: [{ id: 'microservices', name: 'Microservices Golden Signals (Sandbox)', uid: 'microservices-sre' }],
    });
  }
  if (path === '/logs/status') return ok({ is_connected: true, status: 'sandbox_demo', url: 'http://localhost:3100' });
  if (path === '/logs/services') return ok(['job-ai', 'payment-gateway']);
  if (path === '/logs/query') {
    return ok({
      is_connected: true,
      source: 'sandbox_demo',
      total_lines: 2,
      query: query.get('query') || '{app=~".+"}',
      logs: [
        { id: 'log-1', timestamp: nowIso(), severity: 'INFO', service: 'job-ai', message: '[SANDBOX] GET /api/v1/health 200 OK (4.2ms)', labels: { service: 'job-ai' } },
        { id: 'log-2', timestamp: nowIso(), severity: 'WARNING', service: 'job-ai', message: '[SANDBOX] Inference worker pool crossed 80% threshold', labels: { service: 'job-ai' } },
      ],
    });
  }

  // Terraform
  if (path === '/terraform/workspaces' && upper === 'GET') return ok(state.workspaces);
  if (path === '/terraform/workspaces' && upper === 'POST') {
    if (state.workspaces.some((w) => w.slug === body.slug)) {
      return httpError(400, `A workspace with slug '${body.slug}' already exists.`);
    }
    const ws = { id: `ws-${Date.now()}`, ...body, owner_id: DEMO_USER.id, status: 'uninitialized', resources_to_add: 0, resources_to_change: 0, resources_to_destroy: 0, is_approved: false, created_at: nowIso(), updated_at: nowIso() };
    state.workspaces.unshift(ws);
    addAudit(state, 'TERRAFORM_WORKSPACE_CREATE', 'TerraformWorkspace', ws.id, `[SANDBOX] Workspace '${ws.name}' created.`);
    saveState(state);
    return ok(ws);
  }
  if (path.startsWith('/terraform/workspaces/') && upper === 'GET' && !path.endsWith('/runs') && !path.endsWith('/state')) {
    const id = path.split('/')[3];
    return ok(state.workspaces.find((w) => w.id === id) || state.workspaces[0]);
  }
  if (path.endsWith('/runs') && path.startsWith('/terraform/workspaces/')) {
    const id = path.split('/')[3];
    return ok(state.tfRuns.filter((r) => r.workspace_id === id));
  }
  if (path.endsWith('/state') && path.startsWith('/terraform/workspaces/')) {
    return ok([{ address: 'local_file.job_ai_env', resource_type: 'local_file', name: 'job_ai_env' }]);
  }
  if (path.endsWith('/approve') && path.startsWith('/terraform/workspaces/') && upper === 'POST') {
    const id = path.split('/')[3];
    const ws = state.workspaces.find((w) => w.id === id);
    if (ws) {
      ws.is_approved = true;
      ws.approved_by = DEMO_USER.username;
      addAudit(state, 'TERRAFORM_PLAN_APPROVED', 'TerraformWorkspace', ws.id, '[SANDBOX] Execution plan approved.');
      saveState(state);
    }
    return ok(ws);
  }
  if (path.startsWith('/terraform/workspaces/') && upper === 'POST') {
    const parts = path.split('/');
    const id = parts[3];
    const action = parts[4];
    const ws = state.workspaces.find((w) => w.id === id);
    if ((action === 'apply' || action === 'destroy') && ws?.requires_approval && !ws?.is_approved) {
      return httpError(403, `Terraform ${action} blocked: Plan approval is required before executing.`);
    }
    if (ws) {
      ws.status = action === 'plan' ? 'planned' : action === 'apply' ? 'applied' : action === 'init' ? 'initialized' : ws.status;
      if (action === 'apply') ws.is_approved = false;
      state.tfRuns.unshift({ id: `tfrun-${Date.now()}`, workspace_id: ws.id, action, status: 'success', exit_code: 0, output_log: `[SANDBOX] terraform ${action} completed cleanly.`, initiated_by: DEMO_USER.username, duration_seconds: 1, created_at: nowIso() });
      saveState(state);
    }
    return ok({ workspace_id: id, action, status: 'success', exit_code: 0, output: `[SANDBOX] terraform ${action} executed.`, duration_seconds: 1 });
  }

  // Incidents
  if (path === '/incidents/summary') {
    return ok({
      total_active: state.incidents.filter((i) => i.status === 'open' || i.status === 'investigating').length,
      critical_count: state.incidents.filter((i) => i.severity === 'critical').length,
      high_count: state.incidents.filter((i) => i.severity === 'high').length,
      mean_time_to_resolve_minutes: 12.0,
      recent_incidents: state.incidents,
    });
  }
  if (path === '/incidents' && upper === 'GET') return ok(state.incidents);
  if (path === '/incidents' && upper === 'POST') {
    const inc = { id: `inc-${Date.now()}`, ...body, status: 'open', detected_at: nowIso(), evidence_metrics: JSON.stringify({ telemetry_source: 'sandbox_demo', cpu_utilization_percent: 62.1 }), evidence_logs: '[]' };
    state.incidents.unshift(inc);
    saveState(state);
    return ok(inc);
  }
  if (path.startsWith('/incidents/') && upper === 'PATCH') {
    const id = path.split('/')[2];
    const inc = state.incidents.find((i) => i.id === id);
    if (inc) Object.assign(inc, body);
    saveState(state);
    return ok(inc);
  }
  if (path === '/incidents/alerts/list') return ok(state.alerts);
  if (path === '/incidents/alerts' && upper === 'POST') {
    const rule = {
      id: `alert-${Date.now()}`,
      name: body.name,
      metric_name: body.metric_name,
      condition: body.condition || 'gt',
      threshold: String(body.threshold ?? '5.0'),
      duration: body.duration || '2m',
      severity: body.severity || 'warning',
      is_enabled: body.is_enabled ?? true,
    };
    state.alerts.unshift(rule);
    addAudit(state, 'ALERT_RULE_CREATED', 'Alert', rule.id, `[SANDBOX] Alert rule '${rule.name}' created.`);
    saveState(state);
    return ok(rule);
  }

  // Security
  if (path === '/security/secrets' && upper === 'GET') {
    const env = query.get('environment');
    const items = env ? state.secrets.filter((s) => s.environment === env) : state.secrets;
    return ok(items.map((s) => ({ ...s, masked_value: `••••••••••••${s.raw_value.slice(-4)}` })));
  }
  if (path === '/security/secrets/import-env' && upper === 'POST') {
    const env = body.environment || 'production';
    const overwrite = body.overwrite !== false;
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const importedKeys = [];
    for (const rawLine of String(body.raw_env || '').split(/\r?\n/)) {
      let line = rawLine.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      if (line.startsWith('export ')) line = line.slice(7).trim();
      const idx = line.indexOf('=');
      const key = line.slice(0, idx).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      let val = line.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key.length < 2 || !val) {
        skippedCount++;
        continue;
      }
      const existing = state.secrets.find((s) => s.key === key && s.environment === env);
      if (existing) {
        if (!overwrite) {
          skippedCount++;
          continue;
        }
        existing.raw_value = val;
        existing.updated_at = nowIso();
        updatedCount++;
      } else {
        state.secrets.unshift({
          id: `sec-${Date.now()}-${createdCount}`,
          name: key,
          key,
          raw_value: val,
          environment: env,
          description: 'Imported via .env uploader (Sandbox)',
          provider: body.provider || 'local',
          created_by: DEMO_USER.username,
          created_at: nowIso(),
          updated_at: nowIso(),
        });
        createdCount++;
      }
      importedKeys.push(key);
    }
    addAudit(state, 'SECRET_ENV_IMPORTED', 'SecretItem', env, `[SANDBOX] Imported ${createdCount} created, ${updatedCount} updated into ${env}.`);
    saveState(state);
    return ok({ environment: env, created_count: createdCount, updated_count: updatedCount, skipped_count: skippedCount, imported_keys: importedKeys });
  }
  if (path === '/security/secrets/export-env' && upper === 'POST') {
    const env = query.get('environment') || 'production';
    const items = state.secrets.filter((s) => s.environment === env);
    const lines = [`# OpsPilot Sandbox Vault Export (${env})`].concat(items.map((s) => `${s.key}=${s.raw_value}`));
    addAudit(state, 'SECRET_ENV_EXPORTED', 'SecretItem', env, `[SANDBOX] Exported ${items.length} keys for ${env}.`);
    saveState(state);
    return ok({ environment: env, exported_count: items.length, content: `${lines.join('\n')}\n`, exported_by: DEMO_USER.username, exported_at: nowIso() });
  }
  if (path === '/security/secrets' && upper === 'POST') {
    if (state.secrets.some((s) => s.key === body.key && s.environment === body.environment)) {
      return httpError(400, `Secret key '${body.key}' already exists in environment '${body.environment}'.`);
    }
    const item = { id: `sec-${Date.now()}`, name: body.name, key: body.key, raw_value: body.value, environment: body.environment, description: body.description, provider: body.provider, created_by: DEMO_USER.username, created_at: nowIso(), updated_at: nowIso() };
    state.secrets.unshift(item);
    addAudit(state, 'SECRET_CREATED', 'SecretItem', item.id, `[SANDBOX] Secret '${item.key}' created.`);
    saveState(state);
    return ok({ ...item, masked_value: `••••••••••••${item.raw_value.slice(-4)}` });
  }
  if (path.endsWith('/reveal') && path.startsWith('/security/secrets/') && upper === 'POST') {
    const id = path.split('/')[3];
    const sec = state.secrets.find((s) => s.id === id);
    if (!sec) return httpError(404, 'Secret not found.');
    addAudit(state, 'SECRET_REVEALED', 'SecretItem', sec.id, `[SANDBOX] Plaintext secret '${sec.key}' revealed.`);
    saveState(state);
    return ok({ id: sec.id, key: sec.key, plaintext_value: sec.raw_value, revealed_by: DEMO_USER.username, revealed_at: nowIso() });
  }
  if (path.startsWith('/security/secrets/') && upper === 'DELETE') {
    const id = path.split('/')[3];
    state.secrets = state.secrets.filter((s) => s.id !== id);
    saveState(state);
    return ok(null);
  }
  if (path === '/security/scans' && upper === 'GET') return ok(state.scans);
  if (path === '/security/scans' && upper === 'POST') {
    const scan = { ...state.scans[0], id: `scan-${Date.now()}`, image_name: body.image_name, scanned_at: nowIso() };
    state.scans.unshift(scan);
    saveState(state);
    return ok(scan);
  }
  if (path === '/security/audit-logs') return ok(state.auditLogs);

  return ok({});
}
