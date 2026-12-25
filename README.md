# OpsPilot: Open-Source Internal Developer Platform (IDP)

OpsPilot is a self-hostable, MIT-licensed DevOps orchestration, Internal Developer Platform (IDP), and observability console built with React 18, FastAPI, SQLAlchemy, Docker SDK, Kubernetes Python Client, Terraform CLI, Prometheus, Grafana Loki, and Trivy.

Built for both individual student builders learning full-stack DevOps workflows and platform teams managing multi-layer production deployments, OpsPilot consolidates delivery pipelines, container runtimes, Kubernetes workloads, approval-gated Terraform workspaces, SRE incident correlation, and encrypted vault auditing into one control plane.

---

## Visual Walkthrough

### 1. Interactive 5-Layer Control-Plane Workbench
![OpsPilot Interactive 5-Layer Control-Plane Workbench](docs/screenshots/landing-workbench.png)
*Public landing workbench inspecting real endpoint contracts across Git push webhooks, CI pipelines, Docker/K8s runtimes, PromQL/Loki telemetry, and incident governance—switching transparently between healthy live and degraded offline boundaries.*

### 2. Control-Plane Overview & Subsystem Readiness Matrix
![OpsPilot Control-Plane Overview Dashboard](docs/screenshots/dashboard-overview.png)
*Hairline 4-column telemetry summary paired with project service cards, observed Uptime Kuma-style session probe heartbeat strips (`online`, `offline`, `missing`), and the immutable `AuditLog` feed.*

### 3. Cross-Layer Per-Project Trace & Rolling Time-Series Charts
![OpsPilot Cross-Layer Per-Project Trace Inspector](docs/screenshots/project-trace.png)
*Unified `/console/projects/:slug` inspector correlating CI runs, containers, K8s pods, Terraform workspaces, incidents, environment-scoped masked secrets, and PromQL `query_range` curves.*

---

## Verified Platform Architecture at a Glance

- **15** SQLAlchemy relational models managed with **Alembic** migrations (`users`, `teams`, `projects`, `integrations`, `pipelines`, `pipeline_runs`, `clusters`, `deployments`, `terraform_workspaces`, `terraform_runs`, `alerts`, `incidents`, `secrets`, `vulnerability_scans`, `audit_logs`)
- **71** REST API endpoint paths (**81** OpenAPI operations across **13** FastAPI routers + Prometheus `/metrics` endpoint)
- **43** automated backend integration, migration, security, transport, and governance tests (`pytest`) + **4** Playwright browser E2E specs (`test:e2e`)
- **Zero fabricated telemetry**: offline daemons (`Docker`, `Kubernetes`, `Prometheus`, `Loki`, `Terraform`, `Trivy`) report explicit `"offline"` or `"missing"` states with remediation hints

---

## 1. Core Engineering Guarantees

1. **Honest Runtime Readiness (`GET /api/v1/dashboard/subsystems`)**: Probes SQLite/PostgreSQL (`SELECT 1`), `/var/run/docker.sock`, `~/.kube/config`, Prometheus (`/-/healthy`), Loki (`/ready`), `terraform`, and `trivy` concurrently and surfaces setup hints when any component is unconfigured.
2. **Typed Observability DTOs (`MetricsSnapshot`, `LogStreamResult`)**: Prometheus PromQL and Loki LogQL queries return strongly typed responses with explicit `source: "live" | "offline"` unions so incident correlation never falls back to fake synthetic metrics.
3. **Centralized RBAC, Ownership & Audit Governance (`backend/app/core/governance.py`)**: Enforces read-only protection for `viewer` accounts, isolates single-resource reads/writes to owners (`require_owned`), verifies mandatory `X-Hub-Signature-256` HMAC signatures on GitHub webhooks (`HTTP 401` on missing/invalid signatures), and persists request-aware `AuditLog` entries (`record_audit`).
4. **Approval-Gated Terraform IaC**: Isolated workspace directories (`Init`, `Validate`, `Plan`, `Approve`, `Apply`, `Destroy`) enforce `HTTP 403` on both `apply` and `destroy` until an operator approves the current parsed plan; editing `main.tf` invalidates prior approvals.
5. **Authenticated Secrets Vault (`enc:v1:`) & Trivy Scanner**: Encrypts secrets using per-record random 16-byte nonces + HMAC-SHA256 keystreams and integrity tags, masks list values (`••••••••••••7890`), logs every plaintext reveal, and distinguishes `trivy_cli` results from `advisory_fallback`.
6. **Vercel-Ready Dual Transport (`frontend/src/services/transport.js`)**: Automatically switches between live FastAPI instances (`VITE_API_URL` + regex CORS matching `*.vercel.app`) and an interactive in-browser Sandbox Demo adapter persisted in `sessionStorage`.

---

## 2. Beginner Walkthrough: End-to-End Platform Workflow

```mermaid
flowchart LR
    A[1. Register Project Slug] --> B[2. Connect GitHub Webhook]
    B --> C[3. Dispatch CI/CD Pipeline]
    C --> D[4. Monitor Docker & K8s]
    D --> E[5. Gate Terraform Plan]
    E --> F[6. Correlate PromQL & Loki]
    F --> G[7. Trace Per-Project Stack]
```

1. **Register a Service (`/console/projects`)**: Create an application project (e.g., `job-ai`) with repository URL and default branch. Open `/console/projects/:slug` (`ProjectDetail`) to inspect all correlated pipelines, containers, pods, Terraform stacks, incidents, and Loki logs on one page.
2. **Connect GitHub & Dispatch Pipelines (`/console/integrations`, `/console/pipelines`)**: Connect a PAT (`repo`, `workflow`), configure signed `X-Hub-Signature-256` webhooks, and inspect stage-by-stage runs.
3. **Inspect Docker & Kubernetes (`/console/infrastructure/containers`, `/console/infrastructure/kubernetes`)**: View working-set container memory (subtracting `inactive_file` / cgroup v1 `cache` page cache), stream container/pod logs, inspect `CrashLoopBackOff` / waiting reasons, scale replicas, or trigger rolling restarts.
4. **Provision Safely with Terraform (`/console/infrastructure/terraform`)**: Generate locked binary plans (`-out=tfplan` parsed into `+ add / ~ change / - destroy`), approve the diff gate, apply/destroy safely (stale `tfplan` artifacts invalidate on HCL edits), and inspect active state resources.
5. **Observe Metrics, Logs, Incidents & Vault (`/console/observability/*`, `/console/incidents`, `/console/security`)**: Run PromQL `query_range` charts & LogQL queries, triage incidents with automatic PromQL/LogQL evidence attachment, manage encrypted `.env` vaults, and run Trivy image scans.

---

## 3. Repository Structure

```text
Github_Monitoring/
├── backend/
│   ├── alembic/             # Schema migrations (initial_schema covering 15 ORM tables)
│   ├── alembic.ini
│   ├── app/
│   │   ├── api/v1/          # 13 domain routers (71 paths / 81 OpenAPI operations)
│   │   ├── api/deps.py      # Auth + get_writer_user RBAC dependency
│   │   ├── core/            # config.py (CORS_ORIGIN_REGEX), database.py, governance.py, security.py
│   │   ├── models/          # 15 SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic v2 contracts
│   │   └── services/        # Docker, K8s, Prometheus, Loki, Terraform, Security, Incident, Readiness
│   ├── tests/               # 43 pytest integration, migration, security, and governance tests
│   ├── Dockerfile           # Python 3.13-slim + Terraform CLI + Trivy CLI
│   ├── vercel.json          # FastAPI serverless deployment config (`backend/` root directory)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── assets/fonts/    # Self-hosted variable WOFF2 fonts (Archivo, IBM Plex Sans, JetBrains Mono)
│   │   ├── components/
│   │   │   ├── ui/          # ModalDialog (<dialog>), ConfirmDialog, StatusPill, TabPanel, CodeBlock, MetricTile, WorkflowExplainer, TimeSeriesChart, HeartbeatStrip, CommandPalette
│   │   │   └── ...          # Responsive Layout, Navbar, Sidebar
│   │   ├── context/         # Event-driven AuthContext (live HTTP or Sandbox Demo)
│   │   ├── pages/           # Landing, Login, Register, Dashboard, DeployWorkflow, Projects, ProjectDetail, Pipelines, PipelineDetail, Integrations, Containers, Kubernetes, Terraform, Metrics, Dashboards, Logs, Incidents, Security
│   │   └── services/        # transport.js, sandboxAdapter.js, api.js
│   ├── tests/e2e/           # Playwright browser smoke & 320px/1440px responsive suite
│   ├── Dockerfile           # Multi-stage Vite build + nginx SPA server
│   ├── vercel.json          # SPA rewrite rules for Vercel static deployment
│   └── vite.config.js
├── infra/monitoring/
│   └── prometheus.yml       # Default self-scrape config for backend:8000/metrics
├── .github/workflows/
│   ├── ci.yml               # Automated pytest + Vite build CI
│   └── release.yml          # Tagged GHCR image push + GitHub Release notes
├── docker-compose.yml       # Postgres, Backend, Frontend, Prometheus, Loki, Grafana (local build)
├── docker-compose.ghcr.yml  # Prebuilt GHCR image quickstart (no local Docker build required)
├── docker-compose.docker-sock.yml # Opt-in host Docker socket mount override
├── DESIGN.md                # Visual specification (Stark Black / Pure White / Electric Neon)
├── PRODUCT.md               # Domain architecture & UX scope
├── CONTRIBUTING.md          # Local development & PR guidelines
├── CODE_OF_CONDUCT.md       # Contributor Covenant v2.1
├── SECURITY.md              # Vulnerability disclosure & cryptographic notes
└── LICENSE                  # MIT License
```

---

## 4. Quick Start Options

### Option 1A: Docker Compose with Prebuilt GHCR Images (Fastest Self-Host)

Pull the published multi-arch images from GitHub Container Registry without building containers locally:

```bash
git clone https://github.com/ChirayuMarathe/Ops_Pilots.git
cd Ops_Pilots
docker compose -f docker-compose.ghcr.yml up -d

# Optional: mount host Docker socket so container inspection is enabled
docker compose -f docker-compose.ghcr.yml -f docker-compose.docker-sock.yml up -d
```

### Option 1B: Docker Compose Built from Local Source

```bash
git clone https://github.com/ChirayuMarathe/Ops_Pilots.git
cd Ops_Pilots
docker compose up -d --build

# Optional: mount host Docker socket so container inspection is enabled
docker compose -f docker-compose.yml -f docker-compose.docker-sock.yml up -d --build
```

Services started:
- **OpsPilot Console**: http://localhost:3000
- **FastAPI Swagger Docs**: http://localhost:8000/api/v1/docs
- **FastAPI Prometheus Telemetry**: http://localhost:8000/metrics
- **Prometheus**: http://localhost:9090 (pre-configured via `infra/monitoring/prometheus.yml`)
- **Loki**: http://localhost:3100
- **Grafana**: http://localhost:3001

### Option 2: Local Development (Backend + Frontend + Alembic Migrations)

```bash
# 1. Backend
cd backend
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# macOS / Linux:      source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 2. Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Option 3: Full-Stack Vercel Deployment (`frontend/` + `backend/`) or Static Preview

1. **Primary Frontend (`frontend/`):** Import the repository into Vercel with **Root Directory** set to `frontend` and **Framework Preset** set to `Vite` ([`frontend/vercel.json`](frontend/vercel.json) handles SPA routing for deep console links). Set `VITE_API_URL` if linking a FastAPI backend URL.
2. **Backend API (`backend/`):** Optionally import a second Vercel project with **Root Directory** set to `backend` and **Framework Preset** set to `FastAPI` ([`backend/vercel.json`](backend/vercel.json)), plus `SECRET_KEY` and a managed Postgres `DATABASE_URL` / `POSTGRES_URL` (Vercel serverless falls back to `/tmp/opspilot.db` if no external Postgres URL is configured; `CORS_ORIGIN_REGEX` allows `https://*.vercel.app`).
3. **Zero-Backend Sandbox Demo:** Without `VITE_API_URL` configured, open `/login` or click **Launch Sandbox Demo** on the home page to explore projects, CI/CD, Terraform approval gates, incidents, and vault workflows cleanly in the browser.

---

## 5. Running Verification Suites

```bash
# Backend integration, Alembic migration, RBAC, encryption, and readiness tests (43 tests)
backend\venv\Scripts\pytest -v backend/tests

# Frontend production build (Vite) & Playwright E2E smoke tests (1440px & 320px)
npm --prefix frontend run build
npm --prefix frontend run test:e2e
```

---

## 6. Community & License

- [MIT License](LICENSE)
- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Design System](DESIGN.md)
