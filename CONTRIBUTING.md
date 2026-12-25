# Contributing to OpsPilot

Thank you for helping improve OpsPilot, an open-source Internal Developer Platform and observability console.

## Development Setup

### Backend (FastAPI + SQLAlchemy)
```bash
cd backend
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# macOS / Linux:      source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend (React 18 + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```
If running only the frontend (for example, static preview deployment), click **Launch Interactive Sandbox Demo** on `/login` or set `VITE_API_URL` in `.env` to point at your FastAPI instance.

## Engineering Standards

1. **Truthful Telemetry Only**: Never fabricate live green health badges, mock CPU numbers, or synthetic logs when Docker, Kubernetes, Prometheus, or Loki are offline. Always return explicit `"online"`, `"offline"`, `"missing"`, or `"sandbox_demo"` statuses.
2. **Centralized Governance**: Put RBAC checks (`get_writer_user`), resource ownership (`require_owned`), and request-aware audit events (`record_audit`) through [`backend/app/core/governance.py`](backend/app/core/governance.py).
3. **Accessible & Fast UI**: Keep UI transitions fast (`150ms–180ms`), use `<ModalDialog>` / `<ConfirmDialog>` native `<dialog>` primitives, include `tabular-nums` for telemetry metrics, and avoid Unicode emojis or continuous pulse animations.

## Required Checks Before Opening a PR

Run both suites locally:

```bash
# Backend integration, migration & governance suite
pytest -v backend/tests

# Frontend production bundle & Playwright browser smoke tests
npm --prefix frontend run build
npm --prefix frontend run test:e2e
```

All PRs run automatically via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).
