import json
import re
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_writer_user
from app.core.database import get_db
from app.core.governance import is_privileged_user, record_audit, require_owned
from app.models import AuditLog, SecretItem, User, VulnerabilityScan
from app.schemas.security import (
    AuditLogItem,
    ScanResponse,
    ScanTriggerRequest,
    SecretCreate,
    SecretEnvExportResponse,
    SecretEnvImportRequest,
    SecretEnvImportResponse,
    SecretResponse,
    SecretRevealResponse,
    VulnerabilityItem,
)
from app.services.security_service import SecurityService

router = APIRouter()


# -------------------------------------------------------------
# Secrets Vault Management (Never raw plaintext in general view)
# -------------------------------------------------------------
@router.get("/secrets", response_model=List[SecretResponse])
def list_secrets(
    env: Optional[str] = Query(None, alias="environment"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SecretItem)
    if not is_privileged_user(current_user):
        query = query.filter(SecretItem.created_by == current_user.username)
    if env:
        query = query.filter(SecretItem.environment == env)

    secrets = query.order_by(SecretItem.created_at.desc()).all()
    # Mask values
    result = []
    for s in secrets:
        raw_val = SecurityService.decode_value(s.value)
        masked = SecurityService.mask_secret(raw_val)
        result.append(
            SecretResponse(
                id=s.id,
                name=s.name,
                key=s.key,
                masked_value=masked,
                environment=s.environment,
                description=s.description,
                provider=s.provider,
                created_by=s.created_by,
                created_at=s.created_at,
                updated_at=s.updated_at,
            )
        )
    return result


@router.post("/secrets", response_model=SecretResponse, status_code=status.HTTP_201_CREATED)
def create_secret(
    payload: SecretCreate,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    # Check duplicate key in same environment
    existing = (
        db.query(SecretItem)
        .filter(SecretItem.key == payload.key, SecretItem.environment == payload.environment)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Secret key '{payload.key}' already exists in environment '{payload.environment}'.",
        )

    encoded = SecurityService.encode_value(payload.value)
    secret = SecretItem(
        name=payload.name,
        key=payload.key,
        value=encoded,
        environment=payload.environment,
        description=payload.description,
        provider=payload.provider,
        created_by=current_user.username,
    )
    db.add(secret)
    db.commit()
    db.refresh(secret)

    record_audit(
        db,
        user_id=current_user.id,
        action="SECRET_CREATED",
        resource_type="SecretItem",
        resource_id=secret.id,
        details=f"Secret key '{secret.key}' created for environment '{secret.environment}' via provider '{secret.provider}'.",
        request=request,
    )

    masked = SecurityService.mask_secret(payload.value)
    return SecretResponse(
        id=secret.id,
        name=secret.name,
        key=secret.key,
        masked_value=masked,
        environment=secret.environment,
        description=secret.description,
        provider=secret.provider,
        created_by=secret.created_by,
        created_at=secret.created_at,
        updated_at=secret.updated_at,
    )


@router.post("/secrets/{id}/reveal", response_model=SecretRevealResponse)
def reveal_secret(
    id: str,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    secret = db.query(SecretItem).filter(SecretItem.id == id).first()
    require_owned(secret, secret.created_by if secret else None, current_user, "Secret")

    plaintext = SecurityService.decode_value(secret.value)

    # Auditing secret access is mandatory for security compliance
    record_audit(
        db,
        user_id=current_user.id,
        action="SECRET_REVEALED",
        resource_type="SecretItem",
        resource_id=secret.id,
        details=f"Plaintext secret '{secret.key}' was revealed by {current_user.username}.",
        request=request,
    )

    return SecretRevealResponse(
        id=secret.id,
        key=secret.key,
        plaintext_value=plaintext,
        revealed_by=current_user.username,
        revealed_at=datetime.now(timezone.utc),
    )


@router.delete("/secrets/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_secret(
    id: str,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    secret = db.query(SecretItem).filter(SecretItem.id == id).first()
    require_owned(secret, secret.created_by if secret else None, current_user, "Secret")

    secret_key = secret.key
    db.delete(secret)
    db.commit()

    record_audit(
        db,
        user_id=current_user.id,
        action="SECRET_DELETED",
        resource_type="SecretItem",
        resource_id=id,
        details=f"Secret key '{secret_key}' deleted by {current_user.username}.",
        request=request,
    )
    return None


@router.post("/secrets/import-env", response_model=SecretEnvImportResponse)
def import_env_secrets(
    payload: SecretEnvImportRequest,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    """
    Infisical-style bulk .env parser: parses KEY=VALUE lines, encrypts each entry with
    authenticated enc:v1 encryption, and enforces single-owner update isolation.
    """
    created = 0
    updated = 0
    skipped = 0
    imported_keys: List[str] = []

    for raw_line in payload.raw_env.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        if line.startswith("export "):
            line = line[len("export "):].strip()

        raw_key, raw_val = line.split("=", 1)
        clean_key = re.sub(r"[^A-Z0-9_]", "_", raw_key.strip().upper())
        if len(clean_key) < 2:
            skipped += 1
            continue

        clean_val = raw_val.strip()
        if len(clean_val) >= 2 and (
            (clean_val.startswith('"') and clean_val.endswith('"'))
            or (clean_val.startswith("'") and clean_val.endswith("'"))
        ):
            clean_val = clean_val[1:-1]

        if not clean_val:
            skipped += 1
            continue

        existing = (
            db.query(SecretItem)
            .filter(SecretItem.key == clean_key, SecretItem.environment == payload.environment)
            .first()
        )
        encoded = SecurityService.encode_value(clean_val)

        if existing:
            if not payload.overwrite or (
                not is_privileged_user(current_user)
                and existing.created_by not in (current_user.id, current_user.username)
            ):
                skipped += 1
                continue
            existing.value = encoded
            existing.provider = payload.provider
            updated += 1
        else:
            db.add(
                SecretItem(
                    name=clean_key.replace("_", " ").title(),
                    key=clean_key,
                    value=encoded,
                    environment=payload.environment,
                    description="Imported via .env bulk vault uploader",
                    provider=payload.provider,
                    created_by=current_user.username,
                )
            )
            created += 1

        imported_keys.append(clean_key)

    db.commit()
    record_audit(
        db,
        user_id=current_user.id,
        action="SECRET_ENV_IMPORTED",
        resource_type="SecretItem",
        details=(
            f"Bulk .env import to '{payload.environment}' by {current_user.username}: "
            f"{created} created, {updated} updated, {skipped} skipped."
        ),
        request=request,
    )

    return SecretEnvImportResponse(
        environment=payload.environment,
        created_count=created,
        updated_count=updated,
        skipped_count=skipped,
        imported_keys=imported_keys,
    )


@router.post("/secrets/export-env", response_model=SecretEnvExportResponse)
def export_env_secrets(
    env: str = Query("production", alias="environment", pattern="^(production|staging|development)$"),
    request: Request = None,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    """
    Exports user-owned secrets for an environment as .env KEY=VALUE text while
    recording a mandatory compliance audit event.
    """
    query = db.query(SecretItem).filter(SecretItem.environment == env)
    if not is_privileged_user(current_user):
        query = query.filter(SecretItem.created_by == current_user.username)

    secrets = query.order_by(SecretItem.key.asc()).all()
    lines = [
        f"# OpsPilot Vault Export ({env})",
        f"# Exported by {current_user.username} at {datetime.now(timezone.utc).isoformat()}",
    ]
    for s in secrets:
        plaintext = SecurityService.decode_value(s.value)
        safe_val = plaintext.replace('"', '\\"')
        if any(ch.isspace() or ch in '#"' for ch in plaintext):
            lines.append(f'{s.key}="{safe_val}"')
        else:
            lines.append(f"{s.key}={plaintext}")

    record_audit(
        db,
        user_id=current_user.id,
        action="SECRET_ENV_EXPORTED",
        resource_type="SecretItem",
        details=f"Plaintext .env export for '{env}' ({len(secrets)} keys) executed by {current_user.username}.",
        request=request,
    )

    return SecretEnvExportResponse(
        environment=env,
        exported_count=len(secrets),
        content="\n".join(lines) + "\n",
        exported_by=current_user.username,
        exported_at=datetime.now(timezone.utc),
    )


# -------------------------------------------------------------
# Vulnerability Scanning (Trivy Engine)
# -------------------------------------------------------------
@router.get("/scans", response_model=List[ScanResponse])
def list_vulnerability_scans(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scans = db.query(VulnerabilityScan).order_by(VulnerabilityScan.scanned_at.desc()).all()
    results = []
    for s in scans:
        findings_list = []
        scan_source = "trivy_cli"
        if s.findings_json:
            try:
                raw_payload = json.loads(s.findings_json)
                if isinstance(raw_payload, dict):
                    scan_source = raw_payload.get("scan_source", "trivy_cli")
                    raw_findings = raw_payload.get("findings", [])
                else:
                    raw_findings = raw_payload
                findings_list = [VulnerabilityItem(**f) for f in raw_findings]
            except Exception:
                pass
        results.append(
            ScanResponse(
                id=s.id,
                image_name=s.image_name,
                status=s.status,
                scan_source=scan_source,
                critical_count=s.critical_count,
                high_count=s.high_count,
                medium_count=s.medium_count,
                low_count=s.low_count,
                findings=findings_list,
                scanned_at=s.scanned_at,
            )
        )
    return results


@router.post("/scans", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
def trigger_vulnerability_scan(
    payload: ScanTriggerRequest,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    status_str, scan_source, findings, counts = SecurityService.scan_image_with_trivy(payload.image_name)

    findings_payload = {
        "scan_source": scan_source,
        "findings": [f.model_dump() for f in findings],
    }
    scan = VulnerabilityScan(
        image_name=payload.image_name,
        status=status_str,
        critical_count=counts.get("critical", 0),
        high_count=counts.get("high", 0),
        medium_count=counts.get("medium", 0),
        low_count=counts.get("low", 0),
        findings_json=json.dumps(findings_payload),
        scanned_at=datetime.now(timezone.utc),
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    record_audit(
        db,
        user_id=current_user.id,
        action="VULNERABILITY_SCAN_EXECUTED",
        resource_type="VulnerabilityScan",
        resource_id=scan.id,
        details=f"Vulnerability scan ({scan_source}) executed for image '{payload.image_name}'. Detected {scan.critical_count} CRITICAL, {scan.high_count} HIGH.",
        request=request,
    )

    return ScanResponse(
        id=scan.id,
        image_name=scan.image_name,
        status=scan.status,
        scan_source=scan_source,
        critical_count=scan.critical_count,
        high_count=scan.high_count,
        medium_count=scan.medium_count,
        low_count=scan.low_count,
        findings=findings,
        scanned_at=scan.scanned_at,
    )


# -------------------------------------------------------------
# Audit Logs Explorer
# -------------------------------------------------------------
@router.get("/audit-logs", response_model=List[AuditLogItem])
def list_audit_logs(
    action: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(AuditLog)
    if not is_privileged_user(current_user):
        query = query.filter(AuditLog.user_id == current_user.id)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if resource_type:
        query = query.filter(AuditLog.resource_type == resource_type)

    logs = query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    results = []
    for l in logs:
        results.append(
            AuditLogItem(
                id=l.id,
                user_id=l.user_id,
                username=l.user.username if l.user else "system",
                action=l.action,
                resource_type=l.resource_type,
                resource_id=l.resource_id,
                details=l.details,
                ip_address=l.ip_address,
                created_at=l.created_at,
            )
        )
    return results

