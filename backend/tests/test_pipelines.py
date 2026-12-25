def get_auth_token(client, username="pipe_user", email="pipe@example.com"):
    client.post("/api/v1/auth/register", json={
        "email": email,
        "username": username,
        "password": "Password123!"
    })
    resp = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": "Password123!"
    })
    return resp.json()["access_token"]


def test_pipeline_crud_and_trigger(client):
    token = get_auth_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create a project first
    proj_resp = client.post("/api/v1/projects", json={
        "name": "Auth Service",
        "slug": "auth-service",
        "repository_url": "https://github.com/opspilot/auth-service",
        "default_branch": "main"
    }, headers=headers)
    assert proj_resp.status_code == 201
    project_id = proj_resp.json()["id"]

    # 2. Create pipeline
    pipe_payload = {
        "project_id": project_id,
        "name": "Deploy to Staging",
        "workflow_file": ".github/workflows/deploy.yml",
        "trigger_type": "manual",
        "is_active": True
    }
    pipe_resp = client.post("/api/v1/pipelines", json=pipe_payload, headers=headers)
    assert pipe_resp.status_code == 201
    pipe_data = pipe_resp.json()
    assert pipe_data["name"] == "Deploy to Staging"
    pipeline_id = pipe_data["id"]

    # 3. List pipelines
    list_resp = client.get(f"/api/v1/pipelines?project_id={project_id}", headers=headers)
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1

    # 4. Trigger pipeline
    trigger_resp = client.post(
        f"/api/v1/pipelines/{pipeline_id}/trigger",
        json={"branch": "main"},
        headers=headers
    )
    assert trigger_resp.status_code == 200
    run_data = trigger_resp.json()
    assert run_data["run_number"] == 1
    assert run_data["status"] == "in_progress"
    assert len(run_data["stages_data"]) == 5  # Test, Build, Scan, Deploy, Verify

    # 5. List runs
    runs_resp = client.get(f"/api/v1/pipelines/{pipeline_id}/runs", headers=headers)
    assert runs_resp.status_code == 200
    assert len(runs_resp.json()) == 1
    assert runs_resp.json()[0]["id"] == run_data["id"]


def test_pipeline_github_dispatch_resolves_run_id_and_syncs_step_durations(client, db):
    from unittest.mock import AsyncMock, patch
    from app.models import Integration, User

    token = get_auth_token(client, username="gh_sync_user", email="ghsync@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    user = db.query(User).filter(User.username == "gh_sync_user").first()
    db.add(
        Integration(
            user_id=user.id,
            provider="github",
            account_login="gh_sync_user",
            access_token="ghp_test_token",
            scopes="repo,workflow",
            status="connected",
        )
    )
    db.commit()

    proj = client.post(
        "/api/v1/projects",
        json={
            "name": "Sync Service",
            "slug": "sync-service",
            "repository_url": "https://github.com/opspilot/sync-service",
            "default_branch": "main",
        },
        headers=headers,
    ).json()

    pipe = client.post(
        "/api/v1/pipelines",
        json={
            "project_id": proj["id"],
            "name": "CI Sync",
            "workflow_file": ".github/workflows/ci.yml",
            "trigger_type": "manual",
            "is_active": True,
        },
        headers=headers,
    ).json()

    with patch(
        "app.services.github_service.GitHubService.trigger_workflow",
        new=AsyncMock(return_value=True),
    ), patch(
        "app.services.github_service.GitHubService.resolve_latest_workflow_run",
        new=AsyncMock(
            return_value={
                "id": "99887766",
                "html_url": "https://github.com/opspilot/sync-service/actions/runs/99887766",
                "branch": "main",
            }
        ),
    ), patch(
        "app.services.github_service.GitHubService.get_workflow_run_jobs",
        new=AsyncMock(
            return_value=[
                {
                    "id": "101",
                    "name": "build-and-test",
                    "status": "completed",
                    "conclusion": "success",
                    "duration_seconds": 42,
                    "steps": [
                        {
                            "name": "Checkout",
                            "status": "completed",
                            "conclusion": "success",
                            "duration_seconds": 4,
                        },
                        {
                            "name": "pytest",
                            "status": "completed",
                            "conclusion": "success",
                            "duration_seconds": 38,
                        },
                    ],
                }
            ]
        ),
    ):
        trig = client.post(
            f"/api/v1/pipelines/{pipe['id']}/trigger",
            json={"branch": "main"},
            headers=headers,
        )
        assert trig.status_code == 200
        run = trig.json()
        assert run["github_run_id"] == "99887766"
        assert "99887766" in run["html_url"]

        sync = client.post(f"/api/v1/pipelines/runs/{run['id']}/sync", headers=headers)
        assert sync.status_code == 200
        synced = sync.json()
        assert synced["status"] == "completed"
        assert synced["conclusion"] == "success"
        assert synced["duration_seconds"] == 42
        assert synced["stages_data"][0]["steps"][1]["duration_seconds"] == 38

