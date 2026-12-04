from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.workspace import WorkspaceMembership


def ensure_workspace_access(
    db: Session,
    *,
    user_id: str,
    workspace_id: str,
) -> WorkspaceMembership:
    """Verify that the authenticated user is a member of the requested workspace."""
    stmt = select(WorkspaceMembership).where(
        WorkspaceMembership.workspace_id == workspace_id,
        WorkspaceMembership.user_id == user_id,
    )
    membership = db.execute(stmt).scalar_one_or_none()
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workspace access denied.",
        )
    return membership


def get_user_workspace_ids(db: Session, *, user_id: str) -> list[str]:
    """Return all workspace IDs accessible to the authenticated user."""
    stmt = select(WorkspaceMembership.workspace_id).where(
        WorkspaceMembership.user_id == user_id
    )
    return list(db.execute(stmt).scalars().all())
