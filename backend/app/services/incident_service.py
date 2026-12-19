from datetime import datetime, timezone
import json
from typing import Any, Dict, Optional
from sqlalchemy.orm import Session

from app.models import Alert, AuditLog, Incident
from app.services.loki_service import LokiService
from app.services.prometheus_service import PrometheusService


class IncidentService:
    @classmethod
    async def correlate_evidence(cls, incident: Incident) -> Dict[str, Any]:
        """
        Cross-correlates typed MetricsSnapshot (Prometheus) and LogStreamResult (Loki)
        without fabricating telemetry when backing systems are offline.
        """
        metrics_snapshot = await PrometheusService.get_service_metrics_snapshot(incident.service_name)
        if metrics_snapshot.source == "live":
            evidence_metrics: Dict[str, Any] = {"telemetry_source": "live"}
            if metrics_snapshot.service_error_rate is not None:
                evidence_metrics["service_error_rate"] = metrics_snapshot.service_error_rate
            if metrics_snapshot.cpu_utilization_percent is not None:
                evidence_metrics["cpu_utilization_percent"] = metrics_snapshot.cpu_utilization_percent
            if metrics_snapshot.latency_p95_ms is not None:
                evidence_metrics["latency_p95_ms"] = metrics_snapshot.latency_p95_ms
            if len(evidence_metrics) == 1:
                evidence_metrics["status"] = "prometheus_online_no_series"
        else:
            evidence_metrics = {
                "telemetry_source": "offline",
                "reason": metrics_snapshot.error or "Prometheus daemon offline",
            }

        log_stream = await LokiService.get_service_error_logs(incident.service_name, limit=5)
        if log_stream.source == "live" and log_stream.logs:
            evidence_logs = [
                {
                    "timestamp": item.timestamp,
                    "level": item.severity,
                    "line": item.message,
                    "service": item.service,
                    "source": "live",
                }
                for item in log_stream.logs
            ]
        elif log_stream.source == "live":
            evidence_logs = []
        else:
            evidence_logs = [
                {
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "level": "OFFLINE",
                    "line": log_stream.error or f"Loki daemon offline — no live log stream retrieved for {incident.service_name}.",
                    "service": incident.service_name,
                    "source": "offline",
                }
            ]

        return {
            "metrics": evidence_metrics,
            "logs": evidence_logs,
        }

    @classmethod
    async def evaluate_alert_threshold(
        cls, alert: Alert, db: Session, user_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Evaluates an alert condition against empirical Prometheus series data.
        Does NOT fabricate threshold breaches when Prometheus is offline or empty.
        """
        try:
            threshold_val = float(alert.threshold)
        except (TypeError, ValueError):
            threshold_val = 80.0

        res = await PrometheusService.query_instant(alert.metric_name)
        extracted = PrometheusService.extract_latest_scalar(res)

        if res.source != "live" or extracted is None:
            return {
                "alert_id": alert.id,
                "alert_name": alert.name,
                "metric_value": 0.0,
                "threshold_value": threshold_val,
                "is_breached": False,
                "incident_created": None,
                "telemetry_source": res.source if res.source != "live" else "no_data",
                "evaluated_at": datetime.now(timezone.utc),
            }

        metric_val = float(extracted)
        is_breached = False
        if alert.condition == "gt" and metric_val > threshold_val:
            is_breached = True
        elif alert.condition == "lt" and metric_val < threshold_val:
            is_breached = True
        elif alert.condition == "eq" and metric_val == threshold_val:
            is_breached = True

        incident_id = None
        if is_breached:
            existing = (
                db.query(Incident)
                .filter(
                    Incident.service_name == alert.name,
                    Incident.status.in_(["open", "investigating"]),
                )
                .first()
            )
            if not existing:
                incident = Incident(
                    title=f"Breach: {alert.name} exceeded {threshold_val}",
                    service_name=alert.name,
                    severity="critical" if alert.severity == "critical" else "high",
                    status="open",
                    description=f"Alert rule '{alert.name}' triggered. Observed value {metric_val:.2f} breached threshold {threshold_val}.",
                )
                db.add(incident)
                db.flush()

                evidence = await cls.correlate_evidence(incident)
                incident.evidence_metrics = json.dumps(evidence["metrics"])
                incident.evidence_logs = json.dumps(evidence["logs"])
                db.commit()
                db.refresh(incident)
                incident_id = incident.id

                audit = AuditLog(
                    user_id=user_id,
                    action="INCIDENT_AUTO_CREATED",
                    resource_type="Incident",
                    resource_id=incident.id,
                    details=f"Automated incident created from alert rule '{alert.name}'.",
                )
                db.add(audit)
                db.commit()

        return {
            "alert_id": alert.id,
            "alert_name": alert.name,
            "metric_value": metric_val,
            "threshold_value": threshold_val,
            "is_breached": is_breached,
            "incident_created": incident_id,
            "telemetry_source": "live",
            "evaluated_at": datetime.now(timezone.utc),
        }
