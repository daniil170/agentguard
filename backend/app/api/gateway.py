from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.database import get_db
from app.schemas.gateway import (
    AuditEventItem,
    AuditEventListResponse,
    ToolCallRequest,
    ToolCallResponse,
)
from app.services.gateway import evaluate_and_record_tool_call, list_audit_events
from app.services.workspace import ensure_workspace_access, get_user_workspace_ids

router = APIRouter(tags=["gateway"])


@router.post("/tool-calls", response_model=ToolCallResponse)
def post_tool_call(
    payload: ToolCallRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
) -> ToolCallResponse:
    """Evaluate a tool-call request against deterministic policies and persist an audit event."""
    ensure_workspace_access(
        db,
        user_id=current_user.user_id,
        workspace_id=payload.workspace_id,
    )
    return evaluate_and_record_tool_call(db, payload)


@router.get("/audit-events", response_model=AuditEventListResponse)
def get_audit_events(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    workspace_id: str | None = Query(default=None),
    decision: str | None = Query(default=None),
    agent_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
) -> AuditEventListResponse:
    """List persisted audit events scoped to the authenticated user's workspaces."""
    if workspace_id is not None:
        ensure_workspace_access(
            db,
            user_id=current_user.user_id,
            workspace_id=workspace_id,
        )
        allowed_workspace_ids: list[str] | None = None
    else:
        allowed_workspace_ids = get_user_workspace_ids(db, user_id=current_user.user_id)

    events = list_audit_events(
        db,
        workspace_id=workspace_id,
        allowed_workspace_ids=allowed_workspace_ids,
        decision=decision,
        agent_id=agent_id,
        limit=limit,
    )
    items = [
        AuditEventItem(
            id=event.id,
            request_id=event.request_id,
            workspace_id=event.workspace_id,
            agent_id=event.agent_id,
            tool_name=event.tool_name,
            action=event.action,
            resource_type=event.resource_type,
            resource_id=event.resource_id,
            data_class=event.data_class,
            decision=event.decision,
            reason=event.reason,
            matched_policy_ids=list(event.matched_policy_ids),
            risk=event.risk,
            executed=event.executed,
            metadata_summary=dict(event.metadata_summary),
            created_at=event.created_at,
        )
        for event in events
    ]
    return AuditEventListResponse(items=items, count=len(items))
