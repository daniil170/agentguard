from __future__ import annotations

from collections.abc import Iterable
from typing import Any

from app.policy_engine.models import (
    Decision,
    NormalizedToolCall,
    PolicyConditions,
    PolicyEvaluationResult,
    PolicyRule,
    RiskLevel,
    ToolCallInput,
)
from app.policy_engine.normalizer import normalize_tool_call

KNOWN_SAFE_DATA_CLASSES = frozenset({"public", "internal"})
KNOWN_ACTIONS = frozenset({"read", "write", "delete", "transfer", "execute", "export"})
CRITICAL_ACTIONS = frozenset({"delete", "transfer", "execute", "export"})

_DECISION_SEVERITY: dict[Decision, int] = {
    "allow": 1,
    "review": 2,
    "block": 3,
}


def _matches_list_condition(actual: str, expected: list[str] | None) -> bool:
    if expected is None:
        return True
    normalized_expected = {item.strip().lower() for item in expected if item.strip()}
    return actual in normalized_expected


def _matches_any_overlap(actual: tuple[str, ...], expected: list[str] | None) -> bool:
    if expected is None:
        return True
    normalized_expected = {item.strip().lower() for item in expected if item.strip()}
    return bool(set(actual) & normalized_expected)


def _matches_conditions(call: NormalizedToolCall, conditions: PolicyConditions) -> bool:
    if not _matches_list_condition(call.action, conditions.actions):
        return False
    if not _matches_list_condition(call.tool_name, conditions.tool_names):
        return False
    if not _matches_list_condition(call.resource_type, conditions.resource_types):
        return False
    if not _matches_any_overlap(call.resource_tags, conditions.resource_tags):
        return False
    if not _matches_any_overlap(call.requested_scope, conditions.requested_scopes):
        return False
    if not _matches_list_condition(call.data_class, conditions.data_classes):
        return False

    if conditions.minimum_amount is not None:
        if call.amount is None or call.amount < conditions.minimum_amount:
            return False
    if conditions.maximum_amount is not None:
        if call.amount is None or call.amount > conditions.maximum_amount:
            return False

    return True


def _compute_risk(call: NormalizedToolCall, decision: Decision) -> RiskLevel:
    if decision == "block":
        if call.data_class in {"confidential", "restricted"} or call.action == "delete":
            return "critical"
        return "high"
    if decision == "review":
        if call.amount is not None and call.amount >= 1000:
            return "high"
        return "medium"
    return "low"


def _default_fail_closed(call: NormalizedToolCall) -> PolicyEvaluationResult:
    if call.action not in KNOWN_ACTIONS or call.data_class == "restricted":
        return PolicyEvaluationResult(
            decision="block",
            reason=(
                f"Fail-closed block: unknown or restricted operation "
                f"(action='{call.action}', data_class='{call.data_class}')."
            ),
            matched_policy_ids=["system-default-fail-closed"],
            risk="high",
            executed=False,
        )

    if call.action in CRITICAL_ACTIONS or call.data_class not in KNOWN_SAFE_DATA_CLASSES:
        return PolicyEvaluationResult(
            decision="review",
            reason=(
                f"Fail-closed review: no explicit allow policy for critical operation "
                f"(action='{call.action}', data_class='{call.data_class}')."
            ),
            matched_policy_ids=["system-default-review"],
            risk="medium",
            executed=False,
        )

    return PolicyEvaluationResult(
        decision="block",
        reason=(
            f"Fail-closed block: no matching allow policy for "
            f"tool='{call.tool_name}', action='{call.action}'."
        ),
        matched_policy_ids=["system-default-deny"],
        risk="high",
        executed=False,
    )


def evaluate_tool_call(
    raw_input: ToolCallInput | dict[str, Any],
    policies: Iterable[PolicyRule],
    *,
    allowed_scopes: Iterable[str] | None = None,
) -> PolicyEvaluationResult:
    """Deterministically evaluate a tool-call request against enabled policies."""
    call = normalize_tool_call(raw_input)

    matched_rules = [
        rule
        for rule in policies
        if rule.enabled and _matches_conditions(call, rule.conditions)
    ]
    matched_rules.sort(key=lambda r: (-_DECISION_SEVERITY[r.decision], -r.priority, r.id))

    explicit_blocks = [r for r in matched_rules if r.decision == "block"]
    if explicit_blocks:
        top = explicit_blocks[0]
        return PolicyEvaluationResult(
            decision="block",
            reason=top.reason,
            matched_policy_ids=[r.id for r in explicit_blocks],
            risk=_compute_risk(call, "block"),
            executed=False,
        )

    if allowed_scopes is not None:
        normalized_allowed = {s.strip().lower() for s in allowed_scopes if s.strip()}
        disallowed = [s for s in call.requested_scope if s not in normalized_allowed]
        if disallowed:
            return PolicyEvaluationResult(
                decision="block",
                reason=f"Requested scope outside workspace allowlist: {', '.join(disallowed)}.",
                matched_policy_ids=["system-scope-mismatch"],
                risk="high",
                executed=False,
            )

    reviews = [r for r in matched_rules if r.decision == "review"]
    if reviews:
        top = reviews[0]
        return PolicyEvaluationResult(
            decision="review",
            reason=top.reason,
            matched_policy_ids=[r.id for r in reviews],
            risk=_compute_risk(call, "review"),
            executed=False,
        )

    allows = [r for r in matched_rules if r.decision == "allow"]
    if allows:
        top = allows[0]
        return PolicyEvaluationResult(
            decision="allow",
            reason=top.reason,
            matched_policy_ids=[r.id for r in allows],
            risk=_compute_risk(call, "allow"),
            executed=False,
        )

    return _default_fail_closed(call)
