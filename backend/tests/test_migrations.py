import os
import shutil
import tempfile
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_head_creates_all_15_tables():
    tmp_dir = tempfile.mkdtemp(prefix="opspilot_mig_test_")
    try:
        db_file = os.path.join(tmp_dir, "alembic_verify.db").replace("\\", "/")
        db_url = f"sqlite:///{db_file}"

        backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        alembic_ini = os.path.join(backend_root, "alembic.ini")
        cfg = Config(alembic_ini)

        old_env = os.environ.get("DATABASE_URL")
        os.environ["DATABASE_URL"] = db_url
        try:
            command.upgrade(cfg, "head")
        finally:
            if old_env is None:
                os.environ.pop("DATABASE_URL", None)
            else:
                os.environ["DATABASE_URL"] = old_env

        eng = create_engine(db_url)
        tables = set(inspect(eng).get_table_names())
        eng.dispose()

        expected_tables = {
            "alerts",
            "audit_logs",
            "clusters",
            "deployments",
            "incidents",
            "integrations",
            "pipeline_runs",
            "pipelines",
            "projects",
            "secrets",
            "teams",
            "terraform_runs",
            "terraform_workspaces",
            "users",
            "vulnerability_scans",
        }
        assert expected_tables.issubset(tables)
        assert "alembic_version" in tables
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
