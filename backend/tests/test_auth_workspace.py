from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi import HTTPException, status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.auth import AuthenticatedUser, get_auth_provider
from app.core.database import (
    create_engine_from_url,
    create_session_factory,
    get_db,
    init_db,
)
from app.main import app
from app.models.workspace import WorkspaceMembership


class _FakeAuthProvider:
    def __init__(self, valid_tokens: dict[str, AuthenticatedUser]) -> None:
        self._valid_tokens = valid_tokens

    def verify_token(self, token: str) -> AuthenticatedUser:
        user = self._valid_tokens.get(token)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return user


@pytest.fixture()
def auth_client(tmp_path: Path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_auth.db"
    engine = create_engine_from_url(f"sqlite:///{db_file}")
    init_db(engine)
    session_factory = create_session_factory(engine)

    with session_factory() as seed:
        seed.add(
            WorkspaceMembership(
                id="mem-alice-ws-a",
                workspace_id="ws-alice",
                user_id="user-alice",
                role="owner",
            )
        )
        seed.add(
            WorkspaceMembership(
                id="mem-bob-ws-b",
                workspace_id="ws-bob",
                user_id="user-bob",
                role="owner",
            )
        )
        seed.commit()

    def _override_get_db() -> Generator[Session, None, None]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    fake_provider = _FakeAuthProvider(
        valid_tokens={
            "token-alice": AuthenticatedUser(user_id="user-alice", email="alice@example.com"),
            "token-bob": AuthenticatedUser(user_id="user-bob", email="bob@example.com"),
        }
    )

    app.dependency_overrides[get_db] = _override_get_db
    app.dependency_overrides[get_auth_provider] = lambda: fake_provider
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _payload(workspace_id: str) -> dict[str, object]:
    return {
        "workspace_id": workspace_id,
        "agent_id": "demo-agent",
        "tool_name": "documents.read",
        "action": "read",
        "resource": {"type": "document", "id": "doc-1", "tags": ["internal"]},
        "requested_scope": ["documents:read"],
        "data_class": "internal",
        "dry_run": True,
        "metadata": {},
    }


def test_missing_authorization_returns_401(auth_client: TestClient) -> None:
    response = auth_client.post("/api/v1/tool-calls", json=_payload("ws-alice"))
    assert response.status_code == 401


def test_invalid_token_returns_401(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/api/v1/tool-calls",
        json=_payload("ws-alice"),
        headers={"Authorization": "Bearer invalid-token"},
    )
    assert response.status_code == 401


def test_authorized_user_can_access_own_workspace(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/api/v1/tool-calls",
        json=_payload("ws-alice"),
        headers={"Authorization": "Bearer token-alice"},
    )
    assert response.status_code == 200
    assert response.json()["decision"] == "allow"


def test_user_without_workspace_access_gets_403(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/api/v1/tool-calls",
        json=_payload("ws-bob"),
        headers={"Authorization": "Bearer token-alice"},
    )
    assert response.status_code == 403


def test_workspace_spoofing_in_payload_returns_403(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/api/v1/tool-calls",
        json=_payload("ws-unknown"),
        headers={"Authorization": "Bearer token-alice"},
    )
    assert response.status_code == 403


def test_audit_events_isolated_between_workspaces(auth_client: TestClient) -> None:
    alice_post = auth_client.post(
        "/api/v1/tool-calls",
        json=_payload("ws-alice"),
        headers={"Authorization": "Bearer token-alice"},
    )
    assert alice_post.status_code == 200

    # Bob cannot query Alice's workspace directly
    bob_forbidden = auth_client.get(
        "/api/v1/audit-events",
        params={"workspace_id": "ws-alice"},
        headers={"Authorization": "Bearer token-bob"},
    )
    assert bob_forbidden.status_code == 403

    # Bob querying without workspace_id only sees his own workspaces (none here)
    bob_list = auth_client.get(
        "/api/v1/audit-events",
        headers={"Authorization": "Bearer token-bob"},
    )
    assert bob_list.status_code == 200
    assert bob_list.json()["count"] == 0


def test_dev_demo_mode_allows_missing_token_only_in_development(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from fastapi import HTTPException

    from app.core.auth import get_current_user
    from app.core.config import get_settings

    get_settings.cache_clear()
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("ALLOW_DEMO_MODE", "true")
    get_settings.cache_clear()

    user = get_current_user(authorization=None, auth_provider=_FakeAuthProvider({}))
    assert user.user_id == "demo-user"

    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("ALLOW_DEMO_MODE", "true")
    get_settings.cache_clear()

    with pytest.raises(HTTPException) as exc_info:
        get_current_user(authorization=None, auth_provider=_FakeAuthProvider({}))
    assert exc_info.value.status_code == 401
    get_settings.cache_clear()
