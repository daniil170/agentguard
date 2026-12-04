from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

Decision = Literal["allow", "block", "review"]
RiskLevel = Literal["low", "medium", "high", "critical"]


class ToolCallInput(BaseModel):
    """Raw tool-call request passed into the Policy Engine."""

    model_config = ConfigDict(frozen=True)

    workspace_id: str
    agent_id: str
    tool_name: str
    action: str
    resource_type: str
    resource_id: str
    resource_tags: list[str] = Field(default_factory=list)
    requested_scope: list[str] = Field(default_factory=list)
    data_class: str = "internal"
    amount: float | None = None
    currency: str | None = None
    dry_run: bool = True
    metadata: dict[str, Any] = Field(default_factory=dict)


class NormalizedToolCall(BaseModel):
    """Canonical, immutable representation of a tool-call request."""

    model_config = ConfigDict(frozen=True)

    workspace_id: str
    agent_id: str
    tool_name: str
    action: str
    resource_type: str
    resource_id: str
    resource_tags: tuple[str, ...]
    requested_scope: tuple[str, ...]
    data_class: str
    amount: float | None = None
    currency: str | None = None
    dry_run: bool = True
    metadata: dict[str, Any] = Field(default_factory=dict)


class PolicyConditions(BaseModel):
    """Declarative conditions for a deterministic policy rule."""

    model_config = ConfigDict(frozen=True)

    actions: list[str] | None = None
    tool_names: list[str] | None = None
    resource_types: list[str] | None = None
    resource_tags: list[str] | None = None
    requested_scopes: list[str] | None = None
    data_classes: list[str] | None = None
    minimum_amount: float | None = None
    maximum_amount: float | None = None


class PolicyRule(BaseModel):
    """A single declarative policy rule."""

    model_config = ConfigDict(frozen=True)

    id: str
    name: str
    enabled: bool = True
    priority: int = 0
    conditions: PolicyConditions
    decision: Decision
    reason: str


class PolicyEvaluationResult(BaseModel):
    """Deterministic output of evaluating a tool call against policies."""

    model_config = ConfigDict(frozen=True)

    decision: Decision
    reason: str
    matched_policy_ids: list[str]
    risk: RiskLevel
    executed: bool = False
