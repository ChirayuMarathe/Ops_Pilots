from typing import Any, Optional
from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from app.models import AuditLog, User

READ_ONLY_ROLES = {"viewer"}
ADMIN_ROLES = {"admin"}


def is_privileged_user(user: User) -> bool:
    role = (user.role or "").strip().lower()
    return bool(user.is_superuser or role in ADMIN_ROLES)


def require_writer(user: User) -> User:
    if not is_privileged_user(user) and (user.role or "").strip().lower() in READ_ONLY_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Viewer role is read-only. Operator, devops, or developer privileges required.",
        )
    return user


def require_owned(
    resource: Any,
    owner_identifier: Optional[str],
    current_user: User,
    resource_name: str = "Resource",
) -> Any:
    if resource is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{resource_name} not found.",
        )

    if is_privileged_user(current_user):
        return resource

    if owner_identifier not in (current_user.id, current_user.username):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Not authorized to access this {resource_name.lower()}.",
        )
    return resource


def extract_client_ip(request: Optional[Request]) -> Optional[str]:
    if request is None:
        return None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None


def record_audit(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    details: Optional[str] = None,
    user_id: Optional[str] = None,
    request: Optional[Request] = None,
    commit: bool = True,
) -> AuditLog:
    audit = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
        ip_address=extract_client_ip(request),
    )
    db.add(audit)
    if commit:
        db.commit()
    return audit
