from typing import List, Optional
from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_projects: int
    active_deployments: int
    healthy_services: int
    failed_deployments: int
    infrastructure_status: str  # healthy, degraded, critical, offline
    recent_incidents: int


class RecentActivityItem(BaseModel):
    id: str
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    details: Optional[str] = None
    timestamp: str
    user_name: Optional[str] = None


class SubsystemStatusItem(BaseModel):
    id: str
    name: str
    status: str  # online, offline, degraded, missing
    detail: str
    setup_hint: Optional[str] = None


class SubsystemReadinessResponse(BaseModel):
    checked_at: str
    overall_status: str  # healthy, degraded, critical
    online_count: int
    total_count: int
    subsystems: List[SubsystemStatusItem]
