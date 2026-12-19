import json
from unittest.mock import AsyncMock, patch
from app.schemas.observability import (
    LokiLogItem,
    LokiQueryResponse,
    MetricSeries,
    MetricSeriesPoint,
    PrometheusQueryResult,
)


def get_auth_token(client, username="incident_user", email="incident@example.com"):
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "username": username, "password": "Password123!"},
    )
    resp = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": username, "password": "Password123!"},
    )
    return resp.json()["access_token"]


def test_incident_lifecycle_and_evidence(client):
    token = get_auth_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    create_payload = {
        "title": "Payment Gateway Latency Degradation",
        "service_name": "payment-api",
        "severity": "critical",
        "description": "5xx errors spiking following upstream gateway deployment.",
    }
    resp = client.post("/api/v1/incidents", json=create_payload, headers=headers)
    assert resp.status_code == 201
    inc = resp.json()
    assert inc["title"] == "Payment Gateway Latency Degradation"
    assert inc["status"] == "open"
    assert inc["severity"] == "critical"
    assert inc["evidence_metrics"] is not None
    assert inc["evidence_logs"] is not None

    # When daemons are offline in test env, evidence reports offline honestly instead of fake metrics
    parsed_metrics = json.loads(inc["evidence_metrics"])
    assert parsed_metrics["telemetry_source"] == "offline"
    inc_id = inc["id"]

    list_resp = client.get("/api/v1/incidents", headers=headers)
    assert list_resp.status_code == 200
    assert any(i["id"] == inc_id for i in list_resp.json())

    patch_resp = client.patch(
        f"/api/v1/incidents/{inc_id}",
        json={"status": "investigating", "root_cause": "Database connection pool exhausted"},
        headers=headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "investigating"
    assert patch_resp.json()["root_cause"] == "Database connection pool exhausted"

    resolve_resp = client.patch(
        f"/api/v1/incidents/{inc_id}",
        json={"status": "resolved", "resolution_notes": "Increased pool size to 50 connections."},
        headers=headers,
    )
    assert resolve_resp.status_code == 200
    assert resolve_resp.json()["status"] == "resolved"
    assert resolve_resp.json()["resolved_at"] is not None

    summary_resp = client.get("/api/v1/incidents/summary", headers=headers)
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert "total_active" in summary
    assert "mean_time_to_resolve_minutes" in summary


def test_alert_rule_offline_does_not_fabricate_breach(client):
    token = get_auth_token(client, username="alert_user", email="alert@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    alerts_resp = client.get("/api/v1/incidents/alerts/list", headers=headers)
    assert alerts_resp.status_code == 200
    target_alert = alerts_resp.json()[0]

    eval_resp = client.post(f"/api/v1/incidents/alerts/{target_alert['id']}/evaluate", headers=headers)
    assert eval_resp.status_code == 200
    eval_data = eval_resp.json()
    assert eval_data["is_breached"] is False
    assert eval_data["incident_created"] is None
    assert eval_data["telemetry_source"] in ("offline", "no_data")


def test_live_telemetry_correlation_and_breach_contract(client):
    token = get_auth_token(client, username="live_sre", email="live_sre@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    alerts_resp = client.get("/api/v1/incidents/alerts/list", headers=headers)
    target_alert = alerts_resp.json()[0]

    prom_series_result = PrometheusQueryResult(
        query=target_alert["metric_name"],
        result_type="vector",
        source="live",
        series=[
            MetricSeries(
                labels={"service": "payment-api"},
                values=[MetricSeriesPoint(timestamp=1700000000.0, value=12.5)],
            )
        ],
    )
    loki_live_result = LokiQueryResponse(
        is_connected=True,
        source="live",
        total_lines=1,
        query='{service="Payment Gateway 5xx Spike"}',
        logs=[
            LokiLogItem(
                id="1700000000000000000",
                timestamp="2026-12-16T12:00:00+00:00",
                severity="ERROR",
                service="payment-api",
                message="Upstream HTTP 502 from checkout gateway",
                labels={"service": "payment-api"},
            )
        ],
    )

    with patch("app.services.prometheus_service.PrometheusService.check_health", new_callable=AsyncMock, return_value=True), \
         patch("app.services.prometheus_service.PrometheusService.query_instant", new_callable=AsyncMock, return_value=prom_series_result), \
         patch("app.services.loki_service.LokiService.query_logs", new_callable=AsyncMock, return_value=loki_live_result):
        eval_resp = client.post(f"/api/v1/incidents/alerts/{target_alert['id']}/evaluate", headers=headers)
        assert eval_resp.status_code == 200
        eval_data = eval_resp.json()
        assert eval_data["is_breached"] is True
        assert eval_data["metric_value"] == 12.5
        assert eval_data["telemetry_source"] == "live"
        assert eval_data["incident_created"] is not None

        inc_resp = client.get(f"/api/v1/incidents/{eval_data['incident_created']}", headers=headers)
        assert inc_resp.status_code == 200
        inc_data = inc_resp.json()
        metrics = json.loads(inc_data["evidence_metrics"])
        logs = json.loads(inc_data["evidence_logs"])
        assert metrics["telemetry_source"] == "live"
        assert metrics["service_error_rate"] == 12.5
        assert logs[0]["level"] == "ERROR"
        assert "HTTP 502" in logs[0]["line"]
