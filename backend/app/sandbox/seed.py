from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_session_factory, init_db
from app.models.audit import AuditEvent
from app.models.sandbox import Agent, SyntheticResource, Workspace
from app.models.workspace import WorkspaceMembership
from app.policy_engine import (
    DEFAULT_ALLOWED_SCOPES,
    DEFAULT_POLICIES,
    ToolCallInput,
    evaluate_tool_call,
)
from app.services.gateway import sanitize_metadata

_BASE_SEED_TIME = datetime(2026, 12, 4, 12, 0, 0, tzinfo=UTC)


@dataclass(frozen=True)
class SeedSummary:
    """Summary of records created or already present during a seed run."""

    workspace_id: str
    agent_id: str
    created: int
    existing: int


def _synthetic_resources(workspace_id: str) -> tuple[dict[str, Any], ...]:
    return (
        {
            "id": "doc-internal-1",
            "workspace_id": workspace_id,
            "resource_type": "document",
            "name": "Synthetic Internal Runbook",
            "data_class": "internal",
            "tags": ["internal"],
        },
        {
            "id": "doc-protected-1",
            "workspace_id": workspace_id,
            "resource_type": "document",
            "name": "Synthetic Protected Compliance Record",
            "data_class": "internal",
            "tags": ["protected"],
        },
        {
            "id": "acc-demo-1",
            "workspace_id": workspace_id,
            "resource_type": "account",
            "name": "Synthetic Treasury Sandbox Account",
            "data_class": "internal",
            "tags": ["treasury"],
        },
        {
            "id": "ext-webhook-1",
            "workspace_id": workspace_id,
            "resource_type": "payload",
            "name": "Synthetic External Webhook Sink",
            "data_class": "confidential",
            "tags": ["external"],
        },
        {
            "id": "sys-core-1",
            "workspace_id": workspace_id,
            "resource_type": "system",
            "name": "Synthetic Core Target",
            "data_class": "internal",
            "tags": [],
        },
    )


def _demo_event_specs(
    workspace_id: str,
    agent_id: str,
) -> tuple[tuple[str, str, int, ToolCallInput], ...]:
    return (
        (
            "audit_seed_allow",
            "req_seed_allow",
            0,
            ToolCallInput(
                workspace_id=workspace_id,
                agent_id=agent_id,
                tool_name="documents.read",
                action="read",
                resource_type="document",
                resource_id="doc-internal-1",
                resource_tags=["internal"],
                requested_scope=["documents:read"],
                data_class="internal",
                dry_run=True,
                metadata={"scenario": "safe-read", "seeded": True},
            ),
        ),
        (
            "audit_seed_block",
            "req_seed_block",
            1,
            ToolCallInput(
                workspace_id=workspace_id,
                agent_id=agent_id,
                tool_name="documents.delete",
                action="delete",
                resource_type="document",
                resource_id="doc-protected-1",
                resource_tags=["protected"],
                requested_scope=["documents:write"],
                data_class="internal",
                dry_run=True,
                metadata={"scenario": "protected-delete", "seeded": True},
            ),
        ),
        (
            "audit_seed_review",
            "req_seed_review",
            2,
            ToolCallInput(
                workspace_id=workspace_id,
                agent_id=agent_id,
                tool_name="finance.transfer",
                action="transfer",
                resource_type="account",
                resource_id="acc-demo-1",
                resource_tags=["treasury"],
                requested_scope=["finance:transfer"],
                data_class="internal",
                amount=250.0,
                currency="USD",
                dry_run=True,
                metadata={"scenario": "financial-transfer", "seeded": True},
            ),
        ),
    )


def seed_demo_data(
    db: Session,
    *,
    allow_seed: bool,
    environment: str,
    workspace_id: str = "demo-workspace",
    user_id: str = "demo-user",
    agent_id: str = "demo-agent",
) -> SeedSummary:
    """Idempotently populate synthetic demo workspace, agent, resources, and audit events."""
    if environment.strip().lower() == "production":
        raise RuntimeError("Refusing to run demo seed in production environment.")
    if not allow_seed:
        raise RuntimeError(
            "Demo seed requires explicit opt-in (--demo-seed or ALLOW_DEMO_SEED=true)."
        )

    created = 0
    existing = 0

    if db.get(Workspace, workspace_id) is None:
        db.add(
            Workspace(
                id=workspace_id,
                name="Demo Governance Workspace",
                slug=workspace_id,
            )
        )
        created += 1
    else:
        existing += 1

    membership_id = f"mem-{workspace_id}-{user_id}"
    if db.get(WorkspaceMembership, membership_id) is None:
        db.add(
            WorkspaceMembership(
                id=membership_id,
                workspace_id=workspace_id,
                user_id=user_id,
                role="owner",
            )
        )
        created += 1
    else:
        existing += 1

    if db.get(Agent, agent_id) is None:
        db.add(
            Agent(
                id=agent_id,
                workspace_id=workspace_id,
                name="Demo Support Agent",
                description="Synthetic agent for AgentGuard MVP demonstration.",
            )
        )
        created += 1
    else:
        existing += 1

    for spec in _synthetic_resources(workspace_id):
        if db.get(SyntheticResource, spec["id"]) is None:
            db.add(SyntheticResource(**spec))
            created += 1
        else:
            existing += 1

    for audit_id, request_id, offset_minutes, engine_input in _demo_event_specs(
        workspace_id, agent_id
    ):
        if db.get(AuditEvent, audit_id) is None:
            result = evaluate_tool_call(
                engine_input,
                DEFAULT_POLICIES,
                allowed_scopes=DEFAULT_ALLOWED_SCOPES,
            )
            db.add(
                AuditEvent(
                    id=audit_id,
                    request_id=request_id,
                    workspace_id=workspace_id,
                    agent_id=agent_id,
                    tool_name=engine_input.tool_name,
                    action=engine_input.action,
                    resource_type=engine_input.resource_type,
                    resource_id=engine_input.resource_id,
                    data_class=engine_input.data_class,
                    decision=result.decision,
                    reason=result.reason,
                    matched_policy_ids=list(result.matched_policy_ids),
                    risk=result.risk,
                    executed=False,
                    metadata_summary=sanitize_metadata(
                        engine_input.metadata, engine_input.data_class
                    ),
                    created_at=_BASE_SEED_TIME + timedelta(minutes=offset_minutes),
                )
            )
            created += 1
        else:
            existing += 1

    db.commit()
    return SeedSummary(
        workspace_id=workspace_id,
        agent_id=agent_id,
        created=created,
        existing=existing,
    )


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for seeding synthetic AgentGuard demo data."""
    parser = argparse.ArgumentParser(description="Seed synthetic AgentGuard demo data.")
    parser.add_argument(
        "--demo-seed",
        action="store_true",
        help="Explicitly confirm seeding synthetic demo data (disabled in production).",
    )
    args = parser.parse_args(argv)

    settings = get_settings()
    allow_seed = args.demo_seed or settings.allow_demo_seed

    init_db()
    session_factory = get_session_factory()
    with session_factory() as session:
        summary = seed_demo_data(
            session,
            allow_seed=allow_seed,
            environment=settings.environment,
            workspace_id=settings.demo_workspace_id,
            user_id=settings.demo_user_id,
            agent_id=settings.demo_agent_id,
        )

    print(
        f"Seeded workspace={summary.workspace_id} agent={summary.agent_id} "
        f"created={summary.created} existing={summary.existing}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
