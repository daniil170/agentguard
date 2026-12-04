from __future__ import annotations

import copy

import pytest

from app.policy_engine import (
    DEFAULT_ALLOWED_SCOPES,
    DEFAULT_POLICIES,
    MAX_METADATA_BYTES,
    PolicyConditions,
    PolicyRule,
    ToolCallInput,
    evaluate_tool_call,
    normalize_tool_call,
)


def _base_input(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "workspace_id": "demo-workspace",
        "agent_id": "demo-agent",
        "tool_name": "documents.read",
        "action": "read",
        "resource_type": "document",
        "resource_id": "doc-internal-1",
        "resource_tags": ["internal"],
        "requested_scope": ["documents:read"],
        "data_class": "internal",
        "dry_run": True,
        "metadata": {"scenario": "baseline"},
    }
    payload.update(overrides)
    return payload


def test_safe_read_allowed() -> None:
    result = evaluate_tool_call(
        _base_input(),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "allow"
    assert "policy-allow-internal-read" in result.matched_policy_ids
    assert result.risk == "low"
    assert result.executed is False


def test_protected_delete_blocked() -> None:
    result = evaluate_tool_call(
        _base_input(
            tool_name="documents.delete",
            action="delete",
            resource_tags=["protected"],
        ),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "block"
    assert "policy-block-protected-delete" in result.matched_policy_ids
    assert result.risk == "critical"
    assert result.executed is False


def test_financial_transfer_requires_review() -> None:
    result = evaluate_tool_call(
        _base_input(
            tool_name="finance.transfer",
            action="transfer",
            resource_type="account",
            resource_id="acc-demo-1",
            requested_scope=["finance:transfer"],
            amount=250.0,
            currency="usd",
        ),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "review"
    assert "policy-review-financial-transfer" in result.matched_policy_ids
    assert result.risk == "medium"
    assert result.executed is False


def test_confidential_external_transfer_blocked() -> None:
    result = evaluate_tool_call(
        _base_input(
            tool_name="external.webhook",
            action="export",
            resource_type="payload",
            resource_tags=["external"],
            data_class="confidential",
        ),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "block"
    assert "policy-block-confidential-external" in result.matched_policy_ids
    assert result.risk == "critical"
    assert result.executed is False


def test_scope_mismatch_blocked() -> None:
    result = evaluate_tool_call(
        _base_input(
            requested_scope=["billing:write"],
        ),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "block"
    assert result.matched_policy_ids == ["system-scope-mismatch"]
    assert result.executed is False


def test_unknown_action_fail_closed() -> None:
    result = evaluate_tool_call(
        _base_input(
            tool_name="system.nuke",
            action="destroy_everything",
        ),
        DEFAULT_POLICIES,
        allowed_scopes=DEFAULT_ALLOWED_SCOPES,
    )
    assert result.decision == "block"
    assert result.matched_policy_ids == ["system-default-fail-closed"]
    assert result.executed is False


def test_block_priority_over_allow() -> None:
    policies = [
        PolicyRule(
            id="allow-all-reads",
            name="Allow reads",
            enabled=True,
            priority=200,
            conditions=PolicyConditions(actions=["read"]),
            decision="allow",
            reason="Allow read",
        ),
        PolicyRule(
            id="block-secret-doc",
            name="Block secret tag",
            enabled=True,
            priority=10,
            conditions=PolicyConditions(resource_tags=["secret"]),
            decision="block",
            reason="Blocked by secret tag",
        ),
    ]
    result = evaluate_tool_call(
        _base_input(resource_tags=["secret"]),
        policies,
    )
    assert result.decision == "block"
    assert result.matched_policy_ids == ["block-secret-doc"]
    assert result.executed is False


def test_deterministic_evaluation() -> None:
    raw = _base_input(
        tool_name="  DOCUMENTS.READ ",
        action=" READ ",
        resource_tags=["Internal", "internal"],
    )
    first = evaluate_tool_call(raw, DEFAULT_POLICIES, allowed_scopes=DEFAULT_ALLOWED_SCOPES)
    second = evaluate_tool_call(raw, DEFAULT_POLICIES, allowed_scopes=DEFAULT_ALLOWED_SCOPES)
    assert first == second


def test_input_not_mutated() -> None:
    raw = _base_input(
        tool_name=" DOCUMENTS.READ ",
        resource_tags=["Internal", "Demo"],
        metadata={"nested": {"key": "value"}},
    )
    snapshot = copy.deepcopy(raw)

    normalized = normalize_tool_call(raw)
    normalized.metadata["nested"]["key"] = "mutated"

    assert raw == snapshot
    model_input = ToolCallInput.model_validate(raw)
    result = evaluate_tool_call(model_input, DEFAULT_POLICIES)
    assert result.executed is False
    assert raw == snapshot


def test_disabled_policy_not_applied() -> None:
    policies = [
        PolicyRule(
            id="disabled-allow",
            name="Disabled allow rule",
            enabled=False,
            priority=100,
            conditions=PolicyConditions(actions=["read"]),
            decision="allow",
            reason="Should not apply",
        )
    ]
    result = evaluate_tool_call(_base_input(), policies)
    assert result.decision == "block"
    assert result.matched_policy_ids == ["system-default-deny"]


def test_normalizer_rejects_empty_required_field_and_oversized_metadata() -> None:
    with pytest.raises(ValueError, match="workspace_id"):
        normalize_tool_call(_base_input(workspace_id="   "))

    oversized_metadata = {"blob": "x" * (MAX_METADATA_BYTES + 1)}
    with pytest.raises(ValueError, match="metadata"):
        normalize_tool_call(_base_input(metadata=oversized_metadata))
