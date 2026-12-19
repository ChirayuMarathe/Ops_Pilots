# Security Policy

## Supported Versions

Only the latest commit on `main` is actively maintained with security patches.

## Core Security Controls Built Into OpsPilot

- **Secrets Vault (`enc:v1:`)**: Secret values are encrypted with a unique 16-byte nonce via HMAC-SHA256 CTR + HMAC integrity verification using `SECRET_KEY`. List endpoints return masked suffixes (`••••••••••••7890`), and plaintext reveal operations require writer permissions and emit immutable `SECRET_REVEALED` `AuditLog` entries.
- **Mandatory Webhook Verification**: GitHub webhook ingestion (`POST /api/v1/github/webhooks`) requires and verifies `X-Hub-Signature-256` HMAC-SHA256 signatures, returning `HTTP 401` on missing or mismatched signatures.
- **Role & Resource Ownership Isolation**: `viewer` accounts are strictly read-only (`HTTP 403` on mutations/reveals), and non-privileged users are isolated to resources they own via `app/core/governance.py`.
- **Terraform Approval Gates**: Workspaces with `requires_approval=True` block both `apply` and `destroy` with `HTTP 403` unless the current plan diff is explicitly approved; editing `main.tf` invalidates prior approval.

## Reporting a Vulnerability

Please **do not** disclose security vulnerabilities in public GitHub issues.

1. Open a private GitHub Security Advisory on the repository (**Security -> Advisories -> Report a vulnerability**).
2. Include reproduction steps, affected endpoint or component, and impact assessment.
3. Maintainers aim to acknowledge reports within 72 hours and coordinate a fix prior to public disclosure.
