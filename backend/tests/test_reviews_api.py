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
def review_client(tmp_path: Path) -> Generator[TestClient, None, None]:
    engine = create_engine_from_url(f"sqlite:///{tmp_path / 'reviews.db'}")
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


def test_approve_review_event_and_prevent_duplicate(review_client: TestClient) -> None:
    response = review_client.post(
        "/api/v1/reviews/audit_seed_review/decision",
        json={"decision": "approved", "comment": "Verified synthetic amount."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["review_id"].startswith("rev_")
    assert body["audit_event_id"] == "audit_seed_review"
    assert body["workspace_id"] == "demo-workspace"
    assert body["decision"] == "approved"
    assert body["comment"] == "Verified synthetic amount."
    assert body["reviewer_user_id"] == "demo-user"
    assert body["executed"] is False

    duplicate = review_client.post(
        "/api/v1/reviews/audit_seed_review/decision",
        json={"decision": "rejected", "comment": "Second attempt"},
    )
    assert duplicate.status_code == 409


def test_reject_non_review_event_and_missing_event(review_client: TestClient) -> None:
    non_review = review_client.post(
        "/api/v1/reviews/audit_seed_allow/decision",
        json={"decision": "approved"},
    )
    assert non_review.status_code == 409

    missing = review_client.post(
        "/api/v1/reviews/audit_does_not_exist/decision",
        json={"decision": "rejected"},
    )
    assert missing.status_code == 404


def test_review_decision_enforces_workspace_membership(review_client: TestClient) -> None:
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id="other-user",
        email="other@example.com",
    )
    forbidden = review_client.post(
        "/api/v1/reviews/audit_seed_review/decision",
        json={"decision": "approved"},
    )
    assert forbidden.status_code == 403
