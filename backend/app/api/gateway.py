from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.gateway import (
    AuditEventItem,
    AuditEventListResponse,
    ToolCallRequest,
    ToolCallResponse,
)
from app.services.gateway import evaluate_and_record_tool_call, list_audit_events

router = APIRouter(tags=["gateway"])


def _check_auth_boundary(authorization: str | None) -> None:
    """Enforce basic Authorization header format when provided.

    Full Supabase Auth verification will be added in the auth milestone.
    """
    if authorization is None:
        return
    if (
        not authorization.startswith("Bearer ")
        or len(authorization.removeprefix("Bearer ").strip()) == 0
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header.",
        )


def _check_workspace_boundary(workspace_id: str | None) -> None:
    """Reject explicitly forbidden workspace identifiers."""
    if workspace_id is not None and workspace_id.strip().startswith("forbidden-"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to the requested workspace is denied.",
        )


@router.post("/tool-calls", response_model=ToolCallResponse)
def evaluate_tool_call_endpoint(
    payload: ToolCallRequest,
    db: Annotated[Session, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
) -> ToolCallResponse:
    """Evaluate a tool call against policies and record an audit event."""
    _check_auth_boundary(authorization)
    _check_workspace_boundary(payload.workspace_id)
    return evaluate_and_record_tool_call(db, payload)


@router.get("/audit-events", response_model=AuditEventListResponse)
def get_audit_events_endpoint(
    db: Annotated[Session, Depends(get_db)],
    workspace_id: Annotated[str | None, Query()] = None,
    decision: Annotated[str | None, Query()] = None,
    agent_id: Annotated[str | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    authorization: Annotated[str | None, Header()] = None,
) -> AuditEventListResponse:
    """List recorded audit events with optional filters."""
    _check_auth_boundary(authorization)
    _check_workspace_boundary(workspace_id)
    events = list_audit_events(
        db,
        workspace_id=workspace_id,
        decision=decision,
        agent_id=agent_id,
        limit=limit,
    )
    items = [AuditEventItem.model_validate(event) for event in events]
    return AuditEventListResponse(items=items, count=len(items))
