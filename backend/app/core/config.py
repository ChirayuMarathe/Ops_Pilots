import os
import tempfile
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_database_url() -> str:
    """Resolve managed Postgres URLs on hosted platforms or writable /tmp SQLite on Vercel."""
    for env_var in ("DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL", "NEON_DATABASE_URL"):
        candidate = os.environ.get(env_var, "").strip()
        if candidate:
            if candidate.startswith("postgres://"):
                return "postgresql://" + candidate[len("postgres://"):]
            return candidate
    if os.environ.get("VERCEL"):
        tmp_db = os.path.join(tempfile.gettempdir(), "opspilot.db").replace("\\", "/")
        return f"sqlite:///{tmp_db}"
    return "sqlite:///./opspilot.db"


class Settings(BaseSettings):
    PROJECT_NAME: str = "OpsPilot"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "production" if os.environ.get("VERCEL") else "development"

    # Security
    SECRET_KEY: str = "development-secret-key-change-in-production-opspilot-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Database
    DATABASE_URL: str = _default_database_url()

    # Observability
    PROMETHEUS_URL: str = "http://localhost:9090"
    LOKI_URL: str = "http://localhost:3100"
    GRAFANA_URL: str = "http://localhost:3001"

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:8000",
    ]
    CORS_ORIGIN_REGEX: str = r"^https://[a-zA-Z0-9-]+\.vercel\.app$"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: Union[str, None]) -> str:
        raw = str(v or "").strip() or _default_database_url()
        if raw.startswith("postgres://"):
            return "postgresql://" + raw[len("postgres://"):]
        return raw

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()

