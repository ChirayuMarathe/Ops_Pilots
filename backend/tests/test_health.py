def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["platform"] == "OpsPilot"
    assert data["status"] == "online"


def test_health_check(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "ok"


def test_vercel_cors_preflight_allowed(client):
    vercel_origin = "https://opspilot-preview-42.vercel.app"
    response = client.options(
        "/api/v1/auth/login",
        headers={
            "Origin": vercel_origin,
            "Access-Control-Request-Method": "POST",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == vercel_origin


def test_prometheus_metrics_endpoint(client):
    client.get("/api/v1/health")
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "text/plain" in response.headers.get("content-type", "")
    assert "http_request" in response.text


def test_settings_database_url_normalization_and_vercel_fallback(monkeypatch):
    from app.core.config import Settings, _default_database_url

    assert Settings.normalize_database_url("postgres://user:pass@host:5432/db") == "postgresql://user:pass@host:5432/db"

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("POSTGRES_URL", raising=False)
    monkeypatch.delenv("POSTGRES_PRISMA_URL", raising=False)
    monkeypatch.delenv("NEON_DATABASE_URL", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    fallback_url = _default_database_url()
    assert fallback_url.startswith("sqlite:///")
    assert fallback_url.endswith("/opspilot.db")

    monkeypatch.setenv("POSTGRES_URL", "postgres://neon_user:secret@ep-1.aws.neon.tech/neondb?sslmode=require")
    assert _default_database_url().startswith("postgresql://")
    assert Settings.normalize_database_url(_default_database_url()).startswith("postgresql://")

