# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Student builders, solo DevOps engineers, and enterprise platform teams operating application deployments and full-stack observability across one or more projects. Both newcomers who need clear explanations of every workflow and experienced SRE/platform engineers who need deep, unfiltered diagnostics must be able to operate the console immediately.

## Product Purpose

OpsPilot is an open-source, self-hostable Internal Developer Platform (IDP) and observability console. It consolidates a product's complete delivery and runtime lifecycle into one system—repository webhooks, multi-stage CI/CD pipelines, Docker engine telemetry, Kubernetes workloads, approval-gated Terraform Infrastructure as Code, Prometheus Golden Signals, Loki logs, SRE incident correlation, secrets management, and Trivy vulnerability scans—allowing users to track everything for a project and drill into in-depth analysis for each subsystem.

## Positioning

Unlike fragmented dashboards or simulated UI prototypes, OpsPilot bridges developer-friendly clarity with real production seams: every operational screen explains what each stage is doing while connecting directly to live GitHub, Docker, Kubernetes, Prometheus, Loki, Terraform, and Trivy interfaces—and degrades explicitly when external services are offline.

## Operating Context

- Frontend designed to deploy cleanly on static edge hosts (such as Vercel) while communicating with a FastAPI + PostgreSQL (or local SQLite) backend over CORS-safe HTTPS REST APIs, plus an explicit sandbox/demo mode when no live backend is attached.
- Backend integrates with GitHub REST/Webhooks, Docker socket/named pipe, Kubernetes kubeconfig/in-cluster tokens, Prometheus PromQL, Grafana Loki LogQL, Grafana dashboards, Terraform CLI sandboxes, and Trivy CLI.
- Self-hosted all-in-one deployment via `docker-compose.yml` alongside `MIT` open-source repository documentation.

## Capabilities and Constraints

- 15 SQLAlchemy relational models (`backend/app/models/__init__.py`) and 78 FastAPI v1 routes across 13 router modules (`backend/app/api/v1/router.py`), verified by 27 `pytest` integration tests.
- Must maintain strict non-fabrication guarantees: offline services and missing CLI runtimes must display an explicit connection state rather than presenting hardcoded healthy indicators as live status.
- Auth and SPA routing must support Vercel deployments (`VITE_API_URL`, CORS configuration, SPA fallback rewrites, and safe session initialization).
- High-speed UI constraint: zero laggy scroll-reveal animations, pulsing badges, or decorative motion; professional, crisp, responsive interaction only.

## Brand Commitments

- **Direction:** High-contrast dark-first technical developer aesthetic inspired by crisp Black / White / Electric Neon legibility (pinned visual alternatives to be chosen via interactive design scheme demo, replacing the rejected `#222831` / `#948979` / `#DFD0B8` palette).
- **Open-Source Identity:** Clean MIT-licensed OSS presentation with transparent documentation, architecture clarity, working quickstart paths, and contributor ergonomics.
- **No Emojis:** Technical iconography via crisp vector icons (`lucide-react`), never Unicode emoji decoration.

## Evidence on Hand

- Live codebase inspected: `backend/app/main.py`, `backend/app/api/v1/*.py`, `backend/app/services/*.py`, `frontend/src/pages/*.jsx`, `docker-compose.yml`, `README.md`, `Core.md`, `Plan.md`.
- Automated verification baseline: `27 passed` backend tests and `vite build` (`1653` modules) passing prior to Phase B/C/A upgrades.

## Product Principles

1. **Deep Modules, Honest Seams:** Keep routing/UI surfaces thin and place business rules, telemetry parsing, and authorization checks inside testable, deep modules with explicit failure/offline states.
2. **Clarity at Every Layer:** Every DevOps concept (CI stages, cgroups CPU math, K8s rolling restarts, PromQL signals, Terraform approval gates) should be visually self-explanatory for students while exposing full engineering depth for enterprise operators.
3. **Truth Over Cosmetic Green:** Never display "ONLINE" or synthetic metrics without an active live check, and never silently swallow telemetry schema mismatches.
4. **Speed Without Fluff:** Prefer instant render, crisp contrast, keyboard-first accessibility, tabular numerals, and sub-200ms functional transitions over scroll choreography or ornamental motion.
