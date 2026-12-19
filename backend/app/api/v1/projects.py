import re
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_writer_user
from app.core.database import get_db
from app.core.governance import is_privileged_user, record_audit, require_owned
from app.models import Project, User
from app.schemas.project import ProjectCreate, ProjectResponse

router = APIRouter()


@router.get("", response_model=List[ProjectResponse])
def list_projects(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Project)
    if not is_privileged_user(current_user):
        query = query.filter(Project.owner_id == current_user.id)
    return query.offset(skip).limit(limit).all()


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    slug = (project_in.slug or "").strip().lower()
    if not slug:
        slug = re.sub(r"[^a-z0-9]+", "-", project_in.name.lower()).strip("-") or "project"

    existing = db.query(Project).filter(Project.slug == slug).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A project with slug '{slug}' already exists.",
        )

    project = Project(
        name=project_in.name,
        slug=slug,
        description=project_in.description,
        repository_url=project_in.repository_url,
        default_branch=project_in.default_branch or "main",
        owner_id=current_user.id,
        status="active",
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    record_audit(
        db,
        user_id=current_user.id,
        action="PROJECT_CREATE",
        resource_type="Project",
        resource_id=project.id,
        details=f"Project '{project.name}' created by {current_user.username}.",
        request=request,
    )

    return project


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    return require_owned(project, project.owner_id if project else None, current_user, "Project")


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    request: Request,
    current_user: User = Depends(get_writer_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    require_owned(project, project.owner_id if project else None, current_user, "Project")

    project_name = project.name
    db.delete(project)
    db.commit()

    record_audit(
        db,
        user_id=current_user.id,
        action="PROJECT_DELETE",
        resource_type="Project",
        resource_id=project_id,
        details=f"Project '{project_name}' deleted.",
        request=request,
    )

    return None
