import asyncio
from datetime import datetime, timezone
import shutil
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.schemas.dashboard import SubsystemReadinessResponse, SubsystemStatusItem
from app.services.docker_service import DockerService
from app.services.kubernetes_service import KubernetesService
from app.services.loki_service import LokiService
from app.services.prometheus_service import PrometheusService


class ReadinessService:
    @classmethod
    async def probe_all(cls, db: Session) -> SubsystemReadinessResponse:
        # 1. Database connectivity check (synchronous fast query)
        db_ok = True
        db_detail = "Relational metadata store responding to SELECT 1."
        try:
            db.execute(text("SELECT 1"))
        except Exception as exc:
            db_ok = False
            db_detail = f"Database probe failed: {str(exc)}"

        # 2. Run external probes concurrently
        docker_status, k8s_info, prom_ok, loki_ok = await asyncio.gather(
            asyncio.to_thread(DockerService.get_status),
            asyncio.to_thread(KubernetesService.get_cluster_info),
            PrometheusService.check_health(),
            LokiService.check_health(),
        )

        terraform_bin = shutil.which("terraform")
        trivy_bin = shutil.which("trivy")

        subsystems = [
            SubsystemStatusItem(
                id="database",
                name="Metadata Store (SQLAlchemy)",
                status="online" if db_ok else "offline",
                detail=db_detail,
                setup_hint=None if db_ok else "Verify DATABASE_URL or start PostgreSQL container.",
            ),
            SubsystemStatusItem(
                id="docker_engine",
                name="Docker Engine SDK",
                status="online" if docker_status.is_available else "offline",
                detail=(
                    f"Docker {docker_status.server_version} ({docker_status.containers_running} running containers)"
                    if docker_status.is_available
                    else (docker_status.error or "Docker daemon unreachable.")
                ),
                setup_hint=None if docker_status.is_available else "Start Docker Desktop or mount /var/run/docker.sock into backend.",
            ),
            SubsystemStatusItem(
                id="kubernetes",
                name="Kubernetes Control Plane",
                status=k8s_info.status if k8s_info.is_connected else "offline",
                detail=(
                    f"{k8s_info.cluster_name} ({k8s_info.server_version}, {k8s_info.node_count} nodes)"
                    if k8s_info.is_connected
                    else (k8s_info.error or "No cluster kubeconfig configured.")
                ),
                setup_hint=None if k8s_info.is_connected else "Start kind/minikube and ensure ~/.kube/config is readable.",
            ),
            SubsystemStatusItem(
                id="prometheus",
                name="Prometheus (PromQL)",
                status="online" if prom_ok else "offline",
                detail="PromQL /-/healthy endpoint verified." if prom_ok else "Prometheus /-/healthy unreachable.",
                setup_hint=None if prom_ok else "Run Prometheus via docker compose up -d prometheus or set PROMETHEUS_URL.",
            ),
            SubsystemStatusItem(
                id="loki",
                name="Grafana Loki (LogQL)",
                status="online" if loki_ok else "offline",
                detail="Loki /ready endpoint verified." if loki_ok else "Loki log aggregation unreachable.",
                setup_hint=None if loki_ok else "Run Loki via docker compose up -d loki or set LOKI_URL.",
            ),
            SubsystemStatusItem(
                id="terraform",
                name="Terraform CLI Sandbox",
                status="online" if terraform_bin else "missing",
                detail=f"Binary detected at {terraform_bin}" if terraform_bin else "terraform binary not found in system PATH.",
                setup_hint=None if terraform_bin else "Install HashiCorp Terraform CLI and ensure it is in PATH.",
            ),
            SubsystemStatusItem(
                id="trivy",
                name="Trivy CVE Scanner",
                status="online" if trivy_bin else "missing",
                detail=f"Binary detected at {trivy_bin}" if trivy_bin else "Trivy CLI not installed; advisory fallback active.",
                setup_hint=None if trivy_bin else "Install Aqua Security Trivy CLI for live container image scans.",
            ),
        ]

        online_count = sum(1 for s in subsystems if s.status == "online")
        if not db_ok:
            overall = "critical"
        elif online_count == len(subsystems):
            overall = "healthy"
        else:
            overall = "degraded"

        return SubsystemReadinessResponse(
            checked_at=datetime.now(timezone.utc).isoformat(),
            overall_status=overall,
            online_count=online_count,
            total_count=len(subsystems),
            subsystems=subsystems,
        )
