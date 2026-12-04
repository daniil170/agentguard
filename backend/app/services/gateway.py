from __future__ import annotations

from typing import Any
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit import AuditEvent
from app.policy_engine import (
    DEFAULT_ALLOWED_SCOPES,
    DEFAULT_POLICIES,
    ToolCallInput,
    evaluate_tool_call,
)
from app.schemas.gateway import ToolCallRequest, ToolCallResponse

_SENSITIVE_DATA_CLASSES = frozenset({"confidential", "restricted"})


def sanitize_metadata(metadata: dict[str, Any], data_class: str) -> dict[str, Any]:
    """Strip or redact sensitive payloads before persisting audit metadata."""
    normalized_class = data_class.strip().lower()
    if normalized_class in _SENSITIVE_DATA_CLASSES:
        return {
            "redacted": True,
            "keys": sorted(str(k) for k in metadata.keys()),
        }

    summary: dict[str, Any] = {}
    for key, value in metadata.items():
        key_str = str(key)[:64]
        if isinstance(value, str):
            summary[key_str] = value[:128]
        elif isinstance(value, (int, float, bool)) or value is None:
            summary[key_str] = value
        else:
            summary[key_str] = "[omitted]"
    return summary


def evaluate_and_record_tool_call(
    db: Session,
    payload: ToolCallRequest,
) -> ToolCallResponse:
    """Evaluate a tool-call request with the Policy Engine and persist an audit event."""
    engine_input = ToolCallInput(
        workspace_id=payload.workspace_id,
        agent_id=payload.agent_id,
        tool_name=payload.tool_name,
        action=payload.action,
        resource_type=payload.resource.type,
        resource_id=payload.resource.id,
        resource_tags=payload.resource.tags,
        requested_scope=payload.requested_scope,
        data_class=payload.data_class,
        amount=payload.amount,
        currency=payload.currency,
        dry_run=payload.dry_run,
        metadata=payload.metadata,
    )

    result = evaluate_tool_call(
        engine_input,
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )

    request_id = f"req_{uuid4().hex[:12]}"
    audit_event_id = f"audit_{uuid4().hex[:12]}"

    event = AuditEvent(
        id=audit_event_id,
        request_id=request_id,
        workspace_id=payload.workspace_id.strip(),
        agent_id=payload.agent_id.strip(),
        tool_name=payload.tool_name.strip().lower(),
        action=payload.action.strip().lower(),
        resource_type=payload.resource.type.strip().lower(),
        resource_id=payload.resource.id.strip(),
        data_class=payload.data_class.strip().lower(),
        decision=result.decision,
        reason=result.reason,
        matched_policy_ids=list(result.matched_policy_ids),
        risk=result.risk,
        executed=False,
        metadata_summary=sanitize_metadata(payload.metadata, payload.data_class),
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    return ToolCallResponse(
        request_id=request_id,
        decision=result.decision,
        reason=result.reason,
        matched_policy_ids=list(result.matched_policy_ids),
        risk=result.risk,
        executed=False,
        audit_event_id=audit_event_id,
    )


def list_audit_events(
    db: Session,
    *,
    workspace_id: str | None = None,
    allowed_workspace_ids: list[str] | None = None,
    decision: str | None = None,
    agent_id: str | None = None,
    limit: int = 50,
) -> list[AuditEvent]:
    """Query audit events with optional filters, ordered newest first."""
    stmt = select(AuditEvent)
    if workspace_id:
        stmt = stmt.where(AuditEvent.workspace_id == workspace_id.strip())
    elif allowed_workspace_ids is not None:
        if not allowed_workspace_ids:
            return []
        stmt = stmt.where(AuditEvent.workspace_id.in_(allowed_workspace_ids))
    if decision:
        stmt = stmt.where(AuditEvent.decision == decision.strip().lower())
    if agent_id:
        stmt = stmt.where(AuditEvent.agent_id == agent_id.strip())

    stmt = stmt.order_by(AuditEvent.created_at.desc()).limit(limit)
    return list(db.scalars(stmt).all())
