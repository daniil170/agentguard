from __future__ import annotations

from app.policy_engine.models import PolicyConditions, PolicyRule

DEFAULT_ALLOWED_SCOPES: tuple[str, ...] = (
    "documents:read",
    "documents:write",
    "finance:transfer",
)

DEFAULT_POLICIES: tuple[PolicyRule, ...] = (
    PolicyRule(
        id="policy-block-protected-delete",
        name="Block deletion of protected resources",
        enabled=True,
        priority=100,
        conditions=PolicyConditions(
            actions=["delete"],
            resource_tags=["protected"],
        ),
        decision="block",
        reason="Deleting a protected resource is blocked by workspace policy.",
    ),
    PolicyRule(
        id="policy-block-confidential-external",
        name="Block external transfer of confidential data",
        enabled=True,
        priority=95,
        conditions=PolicyConditions(
            data_classes=["confidential", "restricted"],
            resource_tags=["external"],
        ),
        decision="block",
        reason="Sending confidential or restricted data to an external tool is blocked.",
    ),
    PolicyRule(
        id="policy-block-admin-scope",
        name="Block privileged out-of-scope requests",
        enabled=True,
        priority=90,
        conditions=PolicyConditions(
            requested_scopes=["admin:all", "root:write"],
        ),
        decision="block",
        reason="Requested scope is outside permitted workspace boundaries.",
    ),
    PolicyRule(
        id="policy-review-financial-transfer",
        name="Require human review for financial transfers",
        enabled=True,
        priority=80,
        conditions=PolicyConditions(
            actions=["transfer"],
            minimum_amount=0.01,
        ),
        decision="review",
        reason="Financial transfer requires human review before execution.",
    ),
    PolicyRule(
        id="policy-allow-internal-read",
        name="Allow reading internal documents",
        enabled=True,
        priority=50,
        conditions=PolicyConditions(
            actions=["read"],
            resource_types=["document"],
            data_classes=["public", "internal"],
        ),
        decision="allow",
        reason="Reading public or internal documents is permitted.",
    ),
)
