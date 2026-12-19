# OpsPilot: Open-Source Internal Developer Platform (IDP)

OpsPilot is a self-hostable, MIT-licensed DevOps orchestration, Internal Developer Platform (IDP), and observability console built with React 18, FastAPI, SQLAlchemy, Docker SDK, Kubernetes Python Client, Terraform CLI, Prometheus, Grafana Loki, and Trivy.

Built for both individual student builders learning full-stack DevOps workflows and platform teams managing multi-layer production deployments, OpsPilot consolidates delivery pipelines, container runtimes, Kubernetes workloads, approval-gated Terraform workspaces, SRE incident correlation, and encrypted vault auditing into one control plane.

---

## Verified Platform Architecture at a Glance

- **15** SQLAlchemy relational models (`users`, `teams`, `projects`, `integrations`, `pipelines`, `pipeline_runs`, `clusters`, `deployments`, `terraform_workspaces`, `terraform_runs`, `alerts`, `incidents`, `secrets`, `vulnerability_scans`, `audit_logs`)
- **69** REST API endpoint paths (**79** OpenAPI operations across **13** FastAPI routers)
- **36** automated integration, security, transport, and governance tests (`pytest`)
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
3. **Inspect Docker & Kubernetes (`/console/infrastructure/containers`, `/console/infrastructure/kubernetes`)**: View working-set container memory (subtracting `inactive_file` page cache), stream container/pod logs, inspect `CrashLoopBackOff` / waiting reasons, scale replicas, or trigger rolling restarts.
4. **Provision Safely with Terraform (`/console/infrastructure/terraform`)**: Generate plans (`+ add / ~ change / - destroy`), approve the diff gate, apply/destroy safely, and inspect active state resources.
5. **Observe Metrics, Logs, Incidents & Vault (`/console/observability/*`, `/console/incidents`, `/console/security`)**: Run PromQL/LogQL queries, triage incidents with automatic PromQL/LogQL evidence attachment, manage encrypted secrets, and run Trivy image scans.

---

## 3. Repository Structure

```text
Github_Monitoring/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # 13 domain routers (69 paths / 79 OpenAPI operations)
│   │   ├── api/deps.py      # Auth + get_writer_user RBAC dependency
│   │   ├── core/            # config.py (CORS_ORIGIN_REGEX), database.py, governance.py, security.py
│   │   ├── models/          # 15 SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic v2 contracts
│   │   └── services/        # Docker, K8s, Prometheus, Loki, Terraform, Security, Incident, Readiness
│   ├── tests/               # 36 pytest integration, security, and governance tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── assets/fonts/    # Self-hosted variable WOFF2 fonts (Archivo, IBM Plex Sans, JetBrains Mono)
│   │   ├── components/
│   │   │   ├── ui/          # ModalDialog (<dialog>), ConfirmDialog, StatusPill, TabPanel, CodeBlock, MetricTile, WorkflowExplainer
│   │   │   └── ...          # Responsive Layout, Navbar, Sidebar
│   │   ├── context/         # Event-driven AuthContext (live HTTP or Sandbox Demo)
│   │   ├── pages/           # Landing, Login, Register, Dashboard, Projects, ProjectDetail, Pipelines, PipelineDetail, Integrations, Containers, Kubernetes, Terraform, Metrics, Dashboards, Logs, Incidents, Security
│   │   └── services/        # transport.js, sandboxAdapter.js, api.js
│   ├── vercel.json          # SPA rewrite rules for Vercel static deployment
│   └── vite.config.js
├── .github/workflows/ci.yml # Automated pytest + Vite build CI
├── docker-compose.yml       # Postgres, Backend, Frontend, Prometheus, Loki, Grafana
├── DESIGN.md                # Visual specification (Stark Black / Pure White / Electric Neon)
├── PRODUCT.md               # Domain architecture & UX scope
├── CONTRIBUTING.md          # Local development & PR guidelines
├── CODE_OF_CONDUCT.md       # Contributor Covenant v2.1
├── SECURITY.md              # Vulnerability disclosure & cryptographic notes
└── LICENSE                  # MIT License
```

---

## 4. Quick Start Options

### Option 1: Docker Compose Stack (Full Platform + Observability)

```bash
git clone https://github.com/ChirayuMarathe/Ops_Pilots.git
cd Ops_Pilots
docker compose up -d --build
```

Services started:
- **OpsPilot Console**: http://localhost:3000
- **FastAPI Swagger Docs**: http://localhost:8000/api/v1/docs
- **Prometheus**: http://localhost:9090
- **Loki**: http://localhost:3100
- **Grafana**: http://localhost:3001

### Option 2: Local Development (Backend + Frontend)

```bash
# 1. Backend
cd backend
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# macOS / Linux:      source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Option 3: Static Frontend Preview (Vercel + Sandbox Demo)

1. Deploy the `frontend/` directory to Vercel (`frontend/vercel.json` handles SPA routing for deep console links).
2. Set `VITE_API_URL` in Vercel environment variables if linking a self-hosted FastAPI instance (backend `CORS_ORIGIN_REGEX` matches `https://*.vercel.app`).
3. Without a remote backend configured, open `/login` or click **Try Interactive Sandbox Demo** on the home page to explore projects, CI/CD, Terraform approval gates, incidents, and vault workflows cleanly in the browser.

---

## 5. Running Verification Suites

```bash
# Backend integration, RBAC, encryption, and readiness tests (36 tests)
backend\venv\Scripts\pytest -v backend/tests

# Frontend production build (Vite)
npm --prefix frontend run build
```

---

## 6. Community & License

- [MIT License](LICENSE)
- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Design System](DESIGN.md)
