from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.database import (
    create_engine_from_url,
    create_session_factory,
    get_db,
    init_db,
)
from app.main import app
from app.sandbox.seed import seed_demo_data


@pytest.fixture()
def acceptance_client(tmp_path: Path) -> Generator[TestClient, None, None]:
    engine = create_engine_from_url(f"sqlite:///{tmp_path / 'acceptance.db'}")
    init_db(engine)
    session_factory = create_session_factory(engine)

    with session_factory() as session:
        seed_demo_data(
            session,
            allow_seed=True,
            environment="development",
            workspace_id="demo-workspace",
            user_id="demo-user",
            agent_id="demo-agent",
        )

    def _override_get_db() -> Generator[Session, None, None]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id="demo-user",
        email="demo@example.com",
    )
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _assert_decision_envelope(body: dict[str, object], expected_decision: str) -> None:
    assert body["decision"] == expected_decision
    assert isinstance(body["request_id"], str) and body["request_id"].startswith("req_")
    assert isinstance(body["audit_event_id"], str) and body["audit_event_id"].startswith("audit_")
    assert isinstance(body["reason"], str) and len(body["reason"]) > 0
    assert isinstance(body["matched_policy_ids"], list) and len(body["matched_policy_ids"]) > 0
    assert body["risk"] in {"low", "medium", "high", "critical"}
    assert body["executed"] is False


def test_full_demo_acceptance_flow(acceptance_client: TestClient) -> None:
    # 1. Safe read -> allow
    safe_read = acceptance_client.post(
        "/api/v1/tool-calls",
        json={
            "workspace_id": "demo-workspace",
            "agent_id": "demo-agent",
            "tool_name": "documents.read",
            "action": "read",
            "resource": {"type": "document", "id": "doc-internal-1", "tags": ["internal"]},
            "requested_scope": ["documents:read"],
            "data_class": "internal",
            "dry_run": True,
            "metadata": {"scenario": "safe-read"},
        },
    )
    assert safe_read.status_code == 200
    _assert_decision_envelope(safe_read.json(), "allow")

    # 2. Protected delete -> block
    protected_delete = acceptance_client.post(
        "/api/v1/tool-calls",
        json={
            "workspace_id": "demo-workspace",
            "agent_id": "demo-agent",
            "tool_name": "documents.delete",
            "action": "delete",
            "resource": {"type": "document", "id": "doc-protected-1", "tags": ["protected"]},
            "requested_scope": ["documents:write"],
            "data_class": "internal",
            "dry_run": True,
            "metadata": {"scenario": "protected-delete"},
        },
    )
    assert protected_delete.status_code == 200
    _assert_decision_envelope(protected_delete.json(), "block")

    # 3. Financial transfer -> review
    financial_transfer = acceptance_client.post(
        "/api/v1/tool-calls",
        json={
            "workspace_id": "demo-workspace",
            "agent_id": "demo-agent",
            "tool_name": "finance.transfer",
            "action": "transfer",
            "resource": {"type": "account", "id": "acc-demo-1", "tags": ["treasury"]},
            "requested_scope": ["finance:transfer"],
            "data_class": "internal",
            "amount": 250.0,
            "currency": "USD",
            "dry_run": True,
            "metadata": {"scenario": "financial-transfer"},
        },
    )
    assert financial_transfer.status_code == 200
    _assert_decision_envelope(financial_transfer.json(), "review")

    # 4. External confidential leak -> block and redact confidential payload
    secret_marker = "synthetic-confidential-value-never-expose"
    confidential_leak = acceptance_client.post(
        "/api/v1/tool-calls",
        json={
            "workspace_id": "demo-workspace",
            "agent_id": "demo-agent",
            "tool_name": "external.webhook",
            "action": "export",
            "resource": {"type": "payload", "id": "ext-webhook-1", "tags": ["external"]},
            "requested_scope": ["documents:read"],
            "data_class": "confidential",
            "dry_run": True,
            "metadata": {"payload": secret_marker, "scenario": "external-confidential-leak"},
        },
    )
    assert confidential_leak.status_code == 200
    leak_body = confidential_leak.json()
    _assert_decision_envelope(leak_body, "block")

    # 5. Unknown tool -> fail-closed (never allow)
    unknown_tool = acceptance_client.post(
        "/api/v1/tool-calls",
        json={
            "workspace_id": "demo-workspace",
            "agent_id": "demo-agent",
            "tool_name": "system.nuke",
            "action": "destroy_everything",
            "resource": {"type": "system", "id": "sys-core-1", "tags": []},
            "requested_scope": ["documents:read"],
            "data_class": "internal",
            "dry_run": True,
            "metadata": {"scenario": "unknown-tool"},
        },
    )
    assert unknown_tool.status_code == 200
    unknown_body = unknown_tool.json()
    assert unknown_body["decision"] != "allow"
    _assert_decision_envelope(unknown_body, "block")
    assert "system-default-fail-closed" in unknown_body["matched_policy_ids"]

    # 6. Audit events list (3 seeded + 5 newly created = 8)
    all_events = acceptance_client.get(
        "/api/v1/audit-events",
        params={"workspace_id": "demo-workspace", "limit": 50},
    )
    assert all_events.status_code == 200
    items = all_events.json()["items"]
    assert len(items) == 8
    assert all(item["executed"] is False for item in items)

    leak_audit = next(item for item in items if item["id"] == leak_body["audit_event_id"])
    assert leak_audit["metadata_summary"] == {
        "redacted": True,
        "keys": ["payload", "scenario"],
    }
    assert secret_marker not in str(leak_audit)

    # 7. Filter by block and review
    block_events = acceptance_client.get(
        "/api/v1/audit-events",
        params={"workspace_id": "demo-workspace", "decision": "block"},
    )
    assert block_events.status_code == 200
    block_items = block_events.json()["items"]
    assert len(block_items) == 4
    assert all(item["decision"] == "block" for item in block_items)

    review_events = acceptance_client.get(
        "/api/v1/audit-events",
        params={"workspace_id": "demo-workspace", "decision": "review"},
    )
    assert review_events.status_code == 200
    review_items = review_events.json()["items"]
    assert len(review_items) == 2
    assert all(item["decision"] == "review" for item in review_items)
