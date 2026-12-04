from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.policy_engine.models import Decision, RiskLevel


class ResourceRef(BaseModel):
    """Target resource descriptor in a tool-call request."""

    model_config = ConfigDict(extra="forbid")

    type: str = Field(..., min_length=1, max_length=64)
    id: str = Field(..., min_length=1, max_length=128)
    tags: list[str] = Field(default_factory=list)


class ToolCallRequest(BaseModel):
    """Inbound gateway request for evaluating an AI-agent tool call."""

    model_config = ConfigDict(extra="forbid")

    workspace_id: str = Field(..., min_length=1, max_length=128)
    agent_id: str = Field(..., min_length=1, max_length=128)
    tool_name: str = Field(..., min_length=1, max_length=128)
    action: str = Field(..., min_length=1, max_length=64)
    resource: ResourceRef
    requested_scope: list[str] = Field(default_factory=list)
    data_class: str = Field(default="internal", min_length=1, max_length=32)
    amount: float | None = None
    currency: str | None = Field(default=None, max_length=16)
    dry_run: bool = True
    metadata: dict[str, Any] = Field(default_factory=dict)


class ToolCallResponse(BaseModel):
    """Gateway decision response; executed is always false in MVP."""

    request_id: str
    decision: Decision
    reason: str
    matched_policy_ids: list[str]
    risk: RiskLevel
    executed: bool = False
    audit_event_id: str


class AuditEventItem(BaseModel):
    """Serialized audit event returned by the audit-events endpoint."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    request_id: str
    workspace_id: str
    agent_id: str
    tool_name: str
    action: str
    resource_type: str
    resource_id: str
    data_class: str
    decision: str
    reason: str
    matched_policy_ids: list[str]
    risk: str
    executed: bool
    metadata_summary: dict[str, Any]
    created_at: datetime


class AuditEventListResponse(BaseModel):
    """Paginated/limited list of audit events."""

    items: list[AuditEventItem]
    count: int
