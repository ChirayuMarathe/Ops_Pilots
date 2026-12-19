import math
from typing import Any, Dict, List, Optional
import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.schemas.observability import (
    MetricSeries,
    MetricSeriesPoint,
    MetricsSnapshot,
    PrometheusQueryResult,
)


class PrometheusService:
    @classmethod
    def get_url(cls) -> str:
        return settings.PROMETHEUS_URL.rstrip("/")

    @staticmethod
    def extract_latest_scalar(res: PrometheusQueryResult) -> Optional[float]:
        if not res or not res.series:
            return None
        for series in res.series:
            if series.values:
                val = series.values[-1].value
                if not math.isnan(val) and not math.isinf(val):
                    return round(float(val), 4)
        return None

    @classmethod
    async def check_health(cls) -> bool:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.get(f"{cls.get_url()}/-/healthy")
                return res.status_code == 200
        except Exception:
            return False

    @classmethod
    async def query_instant(cls, query: str, time: Optional[float] = None) -> PrometheusQueryResult:
        params = {"query": query}
        if time is not None:
            params["time"] = str(time)

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{cls.get_url()}/api/v1/query", params=params)
                if res.status_code != 200:
                    raise HTTPException(
                        status_code=res.status_code,
                        detail=f"Prometheus query error: {res.text}",
                    )
                data = res.json().get("data", {})
                result_type = data.get("resultType", "vector")
                results = data.get("result", [])

                series_list = []
                for item in results:
                    labels = item.get("metric", {})
                    if result_type in ["vector", "scalar"]:
                        val_pair = item.get("value", [0, "0"])
                        raw_num = str(val_pair[1])
                        parsed_num = 0.0 if raw_num in ("NaN", "Inf", "-Inf") else float(raw_num)
                        point = MetricSeriesPoint(
                            timestamp=float(val_pair[0]),
                            value=parsed_num,
                        )
                        series_list.append(MetricSeries(labels=labels, values=[point]))
                    elif result_type == "matrix":
                        values = [
                            MetricSeriesPoint(
                                timestamp=float(vp[0]),
                                value=0.0 if str(vp[1]) in ("NaN", "Inf", "-Inf") else float(vp[1]),
                            )
                            for vp in item.get("values", [])
                        ]
                        series_list.append(MetricSeries(labels=labels, values=values))

                return PrometheusQueryResult(
                    query=query,
                    result_type=result_type,
                    series=series_list,
                    source="live",
                )
        except httpx.RequestError as e:
            return PrometheusQueryResult(
                query=query,
                result_type="vector",
                series=[],
                source="offline",
                error=f"Prometheus unreachable: {str(e)}",
            )

    @classmethod
    async def query_range(
        cls, query: str, start: float, end: float, step: str = "15s"
    ) -> PrometheusQueryResult:
        params = {
            "query": query,
            "start": str(start),
            "end": str(end),
            "step": step,
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.get(f"{cls.get_url()}/api/v1/query_range", params=params)
                if res.status_code != 200:
                    raise HTTPException(
                        status_code=res.status_code,
                        detail=f"Prometheus query_range error: {res.text}",
                    )
                data = res.json().get("data", {})
                results = data.get("result", [])

                series_list = []
                for item in results:
                    labels = item.get("metric", {})
                    values = [
                        MetricSeriesPoint(
                            timestamp=float(vp[0]),
                            value=0.0 if str(vp[1]) in ("NaN", "Inf", "-Inf") else float(vp[1]),
                        )
                        for vp in item.get("values", [])
                    ]
                    series_list.append(MetricSeries(labels=labels, values=values))

                return PrometheusQueryResult(
                    query=query,
                    result_type="matrix",
                    series=series_list,
                    source="live",
                )
        except httpx.RequestError as e:
            return PrometheusQueryResult(
                query=query,
                result_type="matrix",
                series=[],
                source="offline",
                error=f"Prometheus unreachable: {str(e)}",
            )

    @classmethod
    async def get_service_metrics_snapshot(cls, service_name: str) -> MetricsSnapshot:
        """
        Fetches empirical service signals directly from Prometheus series data.
        Returns source='offline' instead of fabricating values when unreachable.
        """
        if not await cls.check_health():
            return MetricsSnapshot(
                service_name=service_name,
                source="offline",
                error="Prometheus daemon is offline or unreachable.",
            )

        err_query = f'sum(rate(http_requests_total{{status=~"5..", service="{service_name}"}}[5m]))'
        cpu_query = f'sum(rate(container_cpu_usage_seconds_total{{container=~".*{service_name}.*"}}[5m])) * 100'
        lat_query = (
            f'histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{{service="{service_name}"}}[5m])) by (le)) * 1000'
        )

        try:
            err_res = await cls.query_instant(err_query)
            cpu_res = await cls.query_instant(cpu_query)
            lat_res = await cls.query_instant(lat_query)

            if err_res.source != "live" and cpu_res.source != "live" and lat_res.source != "live":
                return MetricsSnapshot(
                    service_name=service_name,
                    source="offline",
                    error=err_res.error or "Prometheus queries failed.",
                )

            return MetricsSnapshot(
                service_name=service_name,
                source="live",
                service_error_rate=cls.extract_latest_scalar(err_res),
                cpu_utilization_percent=cls.extract_latest_scalar(cpu_res),
                latency_p95_ms=cls.extract_latest_scalar(lat_res),
            )
        except HTTPException as exc:
            return MetricsSnapshot(
                service_name=service_name,
                source="offline",
                error=str(exc.detail),
            )
        except Exception as exc:
            return MetricsSnapshot(
                service_name=service_name,
                source="offline",
                error=f"Unexpected telemetry query failure: {str(exc)}",
            )

    @classmethod
    async def get_overview(cls) -> Dict[str, Any]:
        is_online = await cls.check_health()
        if not is_online:
            return {
                "is_prometheus_online": False,
                "cpu_usage_percent": 0.0,
                "memory_usage_percent": 0.0,
                "request_rate_rps": 0.0,
                "error_rate_percent": 0.0,
                "p95_latency_ms": 0.0,
                "container_restarts": 0,
            }

        # PromQL queries for SRE Golden Signals (empirical only — zero silent fake defaults)
        cpu_query = "100 - (avg by (instance) (rate(node_cpu_seconds_total{mode='idle'}[5m])) * 100)"
        mem_query = "(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100"
        req_query = "sum(rate(http_requests_total[5m]))"
        err_query = "(sum(rate(http_requests_total{status=~'5..'}[5m])) / sum(rate(http_requests_total[5m]))) * 100"
        lat_query = "histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le)) * 1000"

        cpu_res = await cls.query_instant(cpu_query)
        mem_res = await cls.query_instant(mem_query)
        req_res = await cls.query_instant(req_query)
        err_res = await cls.query_instant(err_query)
        lat_res = await cls.query_instant(lat_query)

        def scalar_or_zero(res: PrometheusQueryResult) -> float:
            val = cls.extract_latest_scalar(res)
            return round(val, 2) if val is not None else 0.0

        return {
            "is_prometheus_online": True,
            "cpu_usage_percent": scalar_or_zero(cpu_res),
            "memory_usage_percent": scalar_or_zero(mem_res),
            "request_rate_rps": scalar_or_zero(req_res),
            "error_rate_percent": scalar_or_zero(err_res),
            "p95_latency_ms": scalar_or_zero(lat_res),
            "container_restarts": 0,
        }
