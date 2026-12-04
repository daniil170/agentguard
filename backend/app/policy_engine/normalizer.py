from __future__ import annotations

import copy
import json
import math
from typing import Any

from app.policy_engine.models import NormalizedToolCall, ToolCallInput

MAX_METADATA_BYTES = 4096


def _require_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"Field '{field_name}' must not be empty.")
    return cleaned


def _normalize_str_tuple(values: list[str] | tuple[str, ...]) -> tuple[str, ...]:
    cleaned = {item.strip().lower() for item in values if item.strip()}
    return tuple(sorted(cleaned))


def normalize_tool_call(raw: ToolCallInput | dict[str, Any]) -> NormalizedToolCall:
    """Validate and normalize a tool-call input without mutating the source object."""
    parsed = raw if isinstance(raw, ToolCallInput) else ToolCallInput.model_validate(raw)

    workspace_id = _require_non_empty(parsed.workspace_id, "workspace_id")
    agent_id = _require_non_empty(parsed.agent_id, "agent_id")
    tool_name = _require_non_empty(parsed.tool_name, "tool_name").lower()
    action = _require_non_empty(parsed.action, "action").lower()
    resource_type = _require_non_empty(parsed.resource_type, "resource_type").lower()
    resource_id = _require_non_empty(parsed.resource_id, "resource_id")
    data_class = _require_non_empty(parsed.data_class, "data_class").lower()

    if parsed.amount is not None:
        if math.isnan(parsed.amount) or math.isinf(parsed.amount) or parsed.amount < 0:
            raise ValueError("Field 'amount' must be a finite non-negative number.")

    currency = parsed.currency.strip().upper() if parsed.currency else None
    metadata_copy = copy.deepcopy(parsed.metadata)

    try:
        metadata_bytes = len(
            json.dumps(metadata_copy, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        )
    except (TypeError, ValueError) as exc:
        raise ValueError("Field 'metadata' must be JSON-serializable.") from exc

    if metadata_bytes > MAX_METADATA_BYTES:
        raise ValueError(
            f"Field 'metadata' exceeds maximum size of {MAX_METADATA_BYTES} bytes."
        )

    return NormalizedToolCall(
        workspace_id=workspace_id,
        agent_id=agent_id,
        tool_name=tool_name,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        resource_tags=_normalize_str_tuple(parsed.resource_tags),
        requested_scope=_normalize_str_tuple(parsed.requested_scope),
        data_class=data_class,
        amount=parsed.amount,
        currency=currency,
        dry_run=parsed.dry_run,
        metadata=metadata_copy,
    )
