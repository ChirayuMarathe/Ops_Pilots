from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_writer_user
from app.core.database import get_db
from app.core.governance import is_privileged_user, record_audit, require_owned
from app.models import Integration, Pipeline, PipelineRun, Project, User
from app.schemas.pipeline import (
    PipelineCreate,
    PipelineResponse,
    PipelineRunResponse,
    PipelineTriggerRequest,
)
from app.services.github_service import GitHubService

router = APIRouter()


@router.get("", response_model=List[PipelineResponse])
def list_pipelines(
    project_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Pipeline).join(Project, Pipeline.project_id == Project.id)
    if not is_privileged_user(current_user):
        query = query.filter(Project.owner_id == current_user.id)
    if project_id:
        query = query.filter(Pipeline.project_id == project_id)

    return query.all()


@router.post("", response_model=PipelineResponse, status_code=status.HTTP_201_CREATED)
def create_pipeline(
    pipeline_in: PipelineCreate,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == pipeline_in.project_id).first()
    require_owned(project, project.owner_id if project else None, current_user, "Project")

    pipeline = Pipeline(
        project_id=pipeline_in.project_id,
        name=pipeline_in.name,
        workflow_file=pipeline_in.workflow_file,
        workflow_id=pipeline_in.workflow_id,
        trigger_type=pipeline_in.trigger_type,
        is_active=pipeline_in.is_active,
    )
    db.add(pipeline)
    db.commit()
    db.refresh(pipeline)

    record_audit(
        db,
        user_id=current_user.id,
        action="PIPELINE_CREATE",
        resource_type="Pipeline",
        resource_id=pipeline.id,
        details=f"Pipeline '{pipeline.name}' created for project '{project.name}'.",
        request=request,
    )

    return pipeline


@router.get("/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pipeline = db.query(Pipeline).filter(Pipeline.id == pipeline_id).first()
    owner_id = pipeline.project.owner_id if pipeline and pipeline.project else None
    return require_owned(pipeline, owner_id, current_user, "Pipeline")


@router.post("/{pipeline_id}/trigger", response_model=PipelineRunResponse)
async def trigger_pipeline(
    pipeline_id: str,
    trigger_in: PipelineTriggerRequest,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    pipeline = db.query(Pipeline).filter(Pipeline.id == pipeline_id).first()
    owner_id = pipeline.project.owner_id if pipeline and pipeline.project else None
    require_owned(pipeline, owner_id, current_user, "Pipeline")
    project = pipeline.project

    integration = (
        db.query(Integration)
        .filter(Integration.user_id == current_user.id, Integration.provider == "github")
        .first()
    )

    last_run = (
        db.query(PipelineRun)
        .filter(PipelineRun.pipeline_id == pipeline.id)
        .order_by(PipelineRun.run_number.desc())
        .first()
    )
    next_run_number = (last_run.run_number + 1) if last_run else 1

    html_url = None
    github_run_id = None
    if integration and project.repository_url:
        try:
            cleaned_url = project.repository_url.rstrip("/").replace(".git", "")
            parts = cleaned_url.split("/")
            if len(parts) >= 2:
                owner, repo = parts[-2], parts[-1]
                workflow_target = pipeline.workflow_id or pipeline.workflow_file
                await GitHubService.trigger_workflow(
                    token=integration.access_token,
                    owner=owner,
                    repo=repo,
                    workflow_id=workflow_target,
                    ref=trigger_in.branch,
                    inputs=trigger_in.inputs,
                )
                html_url = f"https://github.com/{owner}/{repo}/actions"
                resolved = await GitHubService.resolve_latest_workflow_run(
                    token=integration.access_token,
                    owner=owner,
                    repo=repo,
                    workflow_id=workflow_target,
                    branch=trigger_in.branch,
                )
                if resolved and resolved.get("id"):
                    github_run_id = str(resolved["id"])
                    if resolved.get("html_url"):
                        html_url = resolved["html_url"]
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to dispatch GitHub Actions workflow: {str(e)}",
            )

    initial_stages = [
        {"name": "Run Tests", "status": "in_progress", "conclusion": None, "steps": [
            {"name": "Checkout code", "status": "completed", "conclusion": "success"},
            {"name": "Setup Python / Node", "status": "completed", "conclusion": "success"},
            {"name": "Execute test suite", "status": "in_progress", "conclusion": None},
        ]},
        {"name": "Build Docker Image", "status": "queued", "conclusion": None, "steps": []},
        {"name": "Security Scan (Trivy)", "status": "queued", "conclusion": None, "steps": []},
        {"name": "Deploy to Kubernetes", "status": "queued", "conclusion": None, "steps": []},
        {"name": "Verify Deployment", "status": "queued", "conclusion": None, "steps": []},
    ]

    run = PipelineRun(
        pipeline_id=pipeline.id,
        github_run_id=github_run_id,
        run_number=next_run_number,
        status="in_progress",
        conclusion=None,
        branch=trigger_in.branch,
        triggered_by=current_user.username,
        started_at=datetime.now(timezone.utc),
        html_url=html_url,
        stages_data=initial_stages,
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    record_audit(
        db,
        user_id=current_user.id,
        action="PIPELINE_TRIGGER",
        resource_type="PipelineRun",
        resource_id=run.id,
        details=f"Pipeline '{pipeline.name}' run #{run.run_number} triggered on branch '{trigger_in.branch}' by {current_user.username}.",
        request=request,
    )

    return run


@router.get("/{pipeline_id}/runs", response_model=List[PipelineRunResponse])
def list_pipeline_runs(
    pipeline_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pipeline = db.query(Pipeline).filter(Pipeline.id == pipeline_id).first()
    owner_id = pipeline.project.owner_id if pipeline and pipeline.project else None
    require_owned(pipeline, owner_id, current_user, "Pipeline")

    return (
        db.query(PipelineRun)
        .filter(PipelineRun.pipeline_id == pipeline_id)
        .order_by(PipelineRun.run_number.desc())
        .all()
    )


@router.get("/runs/{run_id}", response_model=PipelineRunResponse)
def get_pipeline_run(
    run_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    run = db.query(PipelineRun).filter(PipelineRun.id == run_id).first()
    owner_id = run.pipeline.project.owner_id if run and run.pipeline and run.pipeline.project else None
    return require_owned(run, owner_id, current_user, "Pipeline run")


@router.post("/runs/{run_id}/sync", response_model=PipelineRunResponse)
async def sync_pipeline_run(
    run_id: str,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    run = db.query(PipelineRun).filter(PipelineRun.id == run_id).first()
    owner_id = run.pipeline.project.owner_id if run and run.pipeline and run.pipeline.project else None
    require_owned(run, owner_id, current_user, "Pipeline run")

    pipeline = run.pipeline
    project = pipeline.project

    integration = (
        db.query(Integration)
        .filter(Integration.user_id == project.owner_id, Integration.provider == "github")
        .first()
    )

    if integration and project.repository_url:
        cleaned_url = project.repository_url.rstrip("/").replace(".git", "")
        parts = cleaned_url.split("/")
        if len(parts) >= 2:
            owner, repo = parts[-2], parts[-1]
            if not run.github_run_id:
                workflow_target = pipeline.workflow_id or pipeline.workflow_file
                resolved = await GitHubService.resolve_latest_workflow_run(
                    token=integration.access_token,
                    owner=owner,
                    repo=repo,
                    workflow_id=workflow_target,
                    branch=run.branch,
                )
                if resolved and resolved.get("id"):
                    run.github_run_id = str(resolved["id"])
                    if resolved.get("html_url"):
                        run.html_url = resolved["html_url"]

            if run.github_run_id:
                jobs = await GitHubService.get_workflow_run_jobs(
                    token=integration.access_token,
                    owner=owner,
                    repo=repo,
                    run_id=run.github_run_id,
                )
                if jobs:
                    run.stages_data = jobs
                    total_job_duration = sum(
                        j.get("duration_seconds") or 0 for j in jobs
                    )
                    if total_job_duration > 0:
                        run.duration_seconds = total_job_duration
                    if all(j.get("status") == "completed" and j.get("conclusion") == "success" for j in jobs):
                        run.status = "completed"
                        run.conclusion = "success"
                        run.completed_at = datetime.now(timezone.utc)
                    elif any(j.get("conclusion") == "failure" for j in jobs):
                        run.status = "completed"
                        run.conclusion = "failure"
                        run.completed_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(run)

    return run
