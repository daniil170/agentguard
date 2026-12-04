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
from app.models.workspace import WorkspaceMembership


@pytest.fixture()
def client(tmp_path: Path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_gateway.db"
    engine = create_engine_from_url(f"sqlite:///{db_file}")
    init_db(engine)
    session_factory = create_session_factory(engine)

    with session_factory() as seed_session:
        for ws_id in ("demo-workspace", "ws-a", "ws-b"):
            seed_session.add(
                WorkspaceMembership(
                    id=f"mem-{ws_id}",
                    workspace_id=ws_id,
                    user_id="test-user",
                    role="owner",
                )
            )
        seed_session.commit()

    def _override_get_db() -> Generator[Session, None, None]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id="test-user",
        email="test@example.com",
    )
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _base_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "workspace_id": "demo-workspace",
        "agent_id": "demo-agent",
        "tool_name": "documents.read",
        "action": "read",
        "resource": {
            "type": "document",
            "id": "doc-internal-1",
            "tags": ["internal"],
        },
        "requested_scope": ["documents:read"],
        "data_class": "internal",
        "dry_run": True,
        "metadata": {"scenario": "safe-read"},
    }
    payload.update(overrides)
    return payload


def test_safe_read_allow_and_audit_event(client: TestClient) -> None:
    response = client.post("/api/v1/tool-calls", json=_base_payload())
    assert response.status_code == 200
    data = response.json()
    assert data["decision"] == "allow"
    assert data["executed"] is False
    assert data["request_id"].startswith("req_")
    assert data["audit_event_id"].startswith("audit_")
    assert "policy-allow-internal-read" in data["matched_policy_ids"]

    audit_resp = client.get("/api/v1/audit-events", params={"workspace_id": "demo-workspace"})
    assert audit_resp.status_code == 200
    audit_data = audit_resp.json()
    assert audit_data["count"] == 1
    assert audit_data["items"][0]["id"] == data["audit_event_id"]
    assert audit_data["items"][0]["executed"] is False


def test_protected_delete_block_and_audit_event(client: TestClient) -> None:
    response = client.post(
        "/api/v1/tool-calls",
        json=_base_payload(
            tool_name="documents.delete",
            action="delete",
            resource={"type": "document", "id": "doc-1", "tags": ["protected"]},
        ),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["decision"] == "block"
    assert data["executed"] is False
    assert "policy-block-protected-delete" in data["matched_policy_ids"]


def test_financial_transfer_review_and_audit_event(client: TestClient) -> None:
    response = client.post(
        "/api/v1/tool-calls",
        json=_base_payload(
            tool_name="finance.transfer",
            action="transfer",
            resource={"type": "account", "id": "acc-1", "tags": []},
            requested_scope=["finance:transfer"],
            amount=500.0,
            currency="USD",
        ),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["decision"] == "review"
    assert data["executed"] is False
    assert "policy-review-financial-transfer" in data["matched_policy_ids"]


def test_invalid_request_returns_400(client: TestClient) -> None:
    response = client.post("/api/v1/tool-calls", json={"workspace_id": "demo-workspace"})
    assert response.status_code == 400


def test_client_cannot_override_decision_or_timestamps(client: TestClient) -> None:
    for forbidden_field, value in [
        ("decision", "allow"),
        ("matched_policy_ids", ["fake-policy"]),
        ("created_at", "2026-01-01T00:00:00Z"),
    ]:
        response = client.post(
            "/api/v1/tool-calls",
            json=_base_payload(**{forbidden_field: value}),
        )
        assert response.status_code == 400


def test_audit_list_filters_and_limit(client: TestClient) -> None:
    client.post("/api/v1/tool-calls", json=_base_payload(agent_id="agent-a"))
    client.post(
        "/api/v1/tool-calls",
        json=_base_payload(
            agent_id="agent-b",
            tool_name="documents.delete",
            action="delete",
            resource={"type": "document", "id": "doc-2", "tags": ["protected"]},
        ),
    )

    resp_block = client.get("/api/v1/audit-events", params={"decision": "block"})
    assert resp_block.status_code == 200
    assert resp_block.json()["count"] == 1
    assert resp_block.json()["items"][0]["agent_id"] == "agent-b"

    resp_limit = client.get("/api/v1/audit-events", params={"limit": 1})
    assert resp_limit.status_code == 200
    assert resp_limit.json()["count"] == 1


def test_confidential_payload_is_not_stored_in_full(client: TestClient) -> None:
    secret_text = "TOP_SECRET_CUSTOMER_SSN_12345"
    response = client.post(
        "/api/v1/tool-calls",
        json=_base_payload(
            tool_name="external.webhook",
            action="export",
            resource={"type": "payload", "id": "p-1", "tags": ["external"]},
            data_class="confidential",
            metadata={"secret_field": secret_text},
        ),
    )
    assert response.status_code == 200
    assert response.json()["decision"] == "block"

    audit_resp = client.get("/api/v1/audit-events")
    assert audit_resp.status_code == 200
    item = audit_resp.json()["items"][0]
    assert item["metadata_summary"] == {"redacted": True, "keys": ["secret_field"]}
    assert secret_text not in str(item)


def test_auth_and_workspace_boundaries(client: TestClient) -> None:
    saved_override = app.dependency_overrides.pop(get_current_user, None)
    try:
        unauth = client.post(
            "/api/v1/tool-calls",
            json=_base_payload(),
            headers={"Authorization": "InvalidToken"},
        )
        assert unauth.status_code == 401
    finally:
        if saved_override is not None:
            app.dependency_overrides[get_current_user] = saved_override

    forbidden = client.post(
        "/api/v1/tool-calls",
        json=_base_payload(workspace_id="forbidden-ws"),
    )
    assert forbidden.status_code == 403
