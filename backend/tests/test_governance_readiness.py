import base64
from app.models import AuditLog, SecretItem, User
from app.services.security_service import ENC_PREFIX, SecurityService


def _register_and_login(client, db, username, email, role=None):
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "username": username, "password": "Password123!"},
    )
    if role is not None:
        user = db.query(User).filter(User.username == username).first()
        user.role = role
        db.commit()
    resp = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": username, "password": "Password123!"},
    )
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_cross_user_isolation_across_projects_terraform_and_secrets(client, db):
    alice_headers = _register_and_login(client, db, "alice_ops", "alice@example.com")
    bob_headers = _register_and_login(client, db, "bob_ops", "bob@example.com")

    # Alice creates project, terraform workspace, and secret
    proj = client.post(
        "/api/v1/projects",
        json={"name": "Alice Service", "slug": "alice-service"},
        headers=alice_headers,
    ).json()
    ws = client.post(
        "/api/v1/terraform/workspaces",
        json={
            "name": "Alice Stack",
            "slug": "alice-stack",
            "main_tf": 'resource "null_resource" "alice" {}\n',
            "requires_approval": True,
        },
        headers=alice_headers,
    ).json()
    sec = client.post(
        "/api/v1/security/secrets",
        json={
            "name": "Alice Token",
            "key": "ALICE_API_KEY",
            "value": "super-secret-value-9911",
            "environment": "production",
        },
        headers=alice_headers,
    ).json()

    # Bob must receive 403 Forbidden on single-resource reads & writes owned by Alice
    assert client.get(f"/api/v1/projects/{proj['id']}", headers=bob_headers).status_code == 403
    assert client.delete(f"/api/v1/projects/{proj['id']}", headers=bob_headers).status_code == 403

    assert client.get(f"/api/v1/terraform/workspaces/{ws['id']}", headers=bob_headers).status_code == 403
    assert client.post(f"/api/v1/terraform/workspaces/{ws['id']}/plan", headers=bob_headers).status_code == 403
    assert client.post(f"/api/v1/terraform/workspaces/{ws['id']}/approve", headers=bob_headers).status_code == 403
    assert client.get(f"/api/v1/terraform/workspaces/{ws['id']}/runs", headers=bob_headers).status_code == 403
    assert client.get(f"/api/v1/terraform/workspaces/{ws['id']}/state", headers=bob_headers).status_code == 403

    # Bob's secrets list and reveal/delete isolation
    bob_secrets = client.get("/api/v1/security/secrets", headers=bob_headers).json()
    assert all(item["id"] != sec["id"] for item in bob_secrets)
    assert client.post(f"/api/v1/security/secrets/{sec['id']}/reveal", headers=bob_headers).status_code == 403
    assert client.delete(f"/api/v1/security/secrets/{sec['id']}", headers=bob_headers).status_code == 403

    # Audit logs scoped to current user for non-privileged users
    bob_audits = client.get("/api/v1/security/audit-logs", headers=bob_headers).json()
    assert all(a["username"] != "alice_ops" for a in bob_audits)


def test_viewer_role_is_strictly_read_only(client, db):
    dev_headers = _register_and_login(client, db, "dev_writer", "dev@example.com")
    viewer_headers = _register_and_login(client, db, "readonly_viewer", "viewer@example.com", role="viewer")

    # Seed one secret by developer
    sec = client.post(
        "/api/v1/security/secrets",
        json={"name": "Shared Masked", "key": "SHARED_KEY", "value": "secret-val-8888", "environment": "staging"},
        headers=dev_headers,
    ).json()

    # Viewer can read summary / subsystems
    assert client.get("/api/v1/dashboard/summary", headers=viewer_headers).status_code == 200
    assert client.get("/api/v1/dashboard/subsystems", headers=viewer_headers).status_code == 200

    # Viewer cannot perform any mutating or secret-reveal action
    assert client.post("/api/v1/projects", json={"name": "Blocked", "slug": "blocked-proj"}, headers=viewer_headers).status_code == 403
    assert client.post(
        "/api/v1/terraform/workspaces",
        json={"name": "Blocked TF", "slug": "blocked-tf", "main_tf": 'resource "null_resource" "blocked" {}\n'},
        headers=viewer_headers,
    ).status_code == 403
    assert client.post("/api/v1/security/secrets", json={"name": "Blocked", "key": "BLOCK_KEY", "value": "abc"}, headers=viewer_headers).status_code == 403
    assert client.post(f"/api/v1/security/secrets/{sec['id']}/reveal", headers=viewer_headers).status_code == 403
    assert client.post("/api/v1/security/scans", json={"image_name": "python:3.11-alpine"}, headers=viewer_headers).status_code == 403
    assert client.post(
        "/api/v1/incidents",
        json={"title": "Blocked", "service_name": "api", "severity": "low"},
        headers=viewer_headers,
    ).status_code == 403


def test_terraform_destroy_requires_plan_approval(client, db):
    headers = _register_and_login(client, db, "tf_destroyer", "tfdestroy@example.com")
    ws = client.post(
        "/api/v1/terraform/workspaces",
        json={
            "name": "Guarded Stack",
            "slug": "guarded-stack",
            "main_tf": 'resource "null_resource" "guarded" {}\n',
            "requires_approval": True,
        },
        headers=headers,
    ).json()

    resp = client.post(f"/api/v1/terraform/workspaces/{ws['id']}/destroy", headers=headers)
    assert resp.status_code == 403
    assert "approval" in resp.json()["detail"].lower()


def test_github_webhook_rejects_missing_signature(client):
    resp = client.post(
        "/api/v1/github/webhooks",
        json={"action": "completed"},
        headers={"X-GitHub-Event": "workflow_run"},
    )
    assert resp.status_code == 401


def test_secret_authenticated_encryption_and_legacy_base64_and_scan_source(client, db):
    headers = _register_and_login(client, db, "crypto_user", "crypto@example.com")

    create_resp = client.post(
        "/api/v1/security/secrets",
        json={"name": "DB Pass", "key": "DB_PASSWORD", "value": "p@ssw0rd-secret-1234", "environment": "production"},
        headers=headers,
    )
    assert create_resp.status_code == 201
    sec_id = create_resp.json()["id"]

    stored = db.query(SecretItem).filter(SecretItem.id == sec_id).first()
    assert stored.value.startswith(ENC_PREFIX)
    legacy_b64 = base64.b64encode(b"p@ssw0rd-secret-1234").decode("utf-8")
    assert stored.value != legacy_b64
    assert SecurityService.decode_value(stored.value) == "p@ssw0rd-secret-1234"
    assert SecurityService.decode_value(legacy_b64) == "p@ssw0rd-secret-1234"

    # Scan returns explicit scan_source and writes request-aware audit record
    scan_resp = client.post("/api/v1/security/scans", json={"image_name": "node:20-alpine"}, headers=headers)
    assert scan_resp.status_code == 201
    scan_data = scan_resp.json()
    assert scan_data["scan_source"] in ("trivy_cli", "advisory_fallback")

    scans_list = client.get("/api/v1/security/scans", headers=headers).json()
    matched = next(s for s in scans_list if s["id"] == scan_data["id"])
    assert matched["scan_source"] == scan_data["scan_source"]

    latest_audit = db.query(AuditLog).filter(AuditLog.resource_id == scan_data["id"]).first()
    assert latest_audit is not None


def test_dashboard_subsystems_readiness_and_empty_incident_mttr(client, db):
    headers = _register_and_login(client, db, "probe_user", "probe@example.com")

    sub_resp = client.get("/api/v1/dashboard/subsystems", headers=headers)
    assert sub_resp.status_code == 200
    payload = sub_resp.json()
    assert payload["total_count"] == 7
    assert payload["overall_status"] in ("healthy", "degraded", "critical")
    ids = {item["id"] for item in payload["subsystems"]}
    assert ids == {"database", "docker_engine", "kubernetes", "prometheus", "loki", "terraform", "trivy"}
    db_item = next(item for item in payload["subsystems"] if item["id"] == "database")
    assert db_item["status"] == "online"

    summary_resp = client.get("/api/v1/dashboard/summary", headers=headers)
    assert summary_resp.status_code == 200
    assert summary_resp.json()["infrastructure_status"] in ("healthy", "degraded", "critical")

    inc_summary = client.get("/api/v1/incidents/summary", headers=headers)
    assert inc_summary.status_code == 200
    assert inc_summary.json()["mean_time_to_resolve_minutes"] == 0.0


def test_infisical_bulk_env_import_and_export_with_viewer_and_owner_controls(client, db):
    owner_headers = _register_and_login(client, db, "env_owner", "env_owner@example.com")
    viewer_headers = _register_and_login(client, db, "env_viewer", "env_viewer@example.com", role="viewer")
    other_headers = _register_and_login(client, db, "env_other", "env_other@example.com")

    raw_env = """
    # Production configuration
    export STRIPE_API_KEY="sk_live_abc1234"
    DATABASE_URL=postgresql://opspilot:secretpass@db:5432/opspilot
    EMPTY_IGNORED=
    """
    assert (
        client.post(
            "/api/v1/security/secrets/import-env",
            json={"raw_env": raw_env, "environment": "production"},
            headers=viewer_headers,
        ).status_code
        == 403
    )

    imp_resp = client.post(
        "/api/v1/security/secrets/import-env",
        json={"raw_env": raw_env, "environment": "production", "overwrite": True},
        headers=owner_headers,
    )
    assert imp_resp.status_code == 200
    imp_data = imp_resp.json()
    assert imp_data["created_count"] == 2
    assert set(imp_data["imported_keys"]) == {"STRIPE_API_KEY", "DATABASE_URL"}

    # Other user cannot overwrite owner's keys via import-env
    other_imp = client.post(
        "/api/v1/security/secrets/import-env",
        json={"raw_env": "STRIPE_API_KEY=hijacked_value\nNEW_OWN_KEY=own_val_1234\n", "environment": "production"},
        headers=other_headers,
    ).json()
    assert other_imp["created_count"] == 1
    assert other_imp["skipped_count"] == 1

    # Owner export only emits owner's keys and audits the export
    exp_resp = client.post(
        "/api/v1/security/secrets/export-env?environment=production",
        headers=owner_headers,
    )
    assert exp_resp.status_code == 200
    exp_data = exp_resp.json()
    assert exp_data["exported_count"] == 2
    assert "STRIPE_API_KEY=sk_live_abc1234" in exp_data["content"]
    assert "NEW_OWN_KEY" not in exp_data["content"]

    audits = client.get("/api/v1/security/audit-logs?action=SECRET_ENV", headers=owner_headers).json()
    actions = {a["action"] for a in audits}
    assert "SECRET_ENV_IMPORTED" in actions
    assert "SECRET_ENV_EXPORTED" in actions
