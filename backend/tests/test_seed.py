from __future__ import annotations

from pathlib import Path

import pytest
from sqlalchemy import func, select

from app.core.database import create_engine_from_url, create_session_factory, init_db
from app.models.audit import AuditEvent
from app.models.sandbox import Agent, SyntheticResource, Workspace
from app.models.workspace import WorkspaceMembership
from app.sandbox.seed import seed_demo_data


def test_seed_demo_data_is_idempotent_and_synthetic(tmp_path: Path) -> None:
    engine = create_engine_from_url(f"sqlite:///{tmp_path / 'seed.db'}")
    init_db(engine)
    session_factory = create_session_factory(engine)

    try:
        with session_factory() as session:
            first = seed_demo_data(session, allow_seed=True, environment="development")
            assert first.workspace_id == "demo-workspace"
            assert first.agent_id == "demo-agent"
            assert first.created == 11
            assert first.existing == 0

            second = seed_demo_data(session, allow_seed=True, environment="development")
            assert second.created == 0
            assert second.existing == 11

            assert session.scalar(select(func.count()).select_from(Workspace)) == 1
            assert session.scalar(select(func.count()).select_from(WorkspaceMembership)) == 1
            assert session.scalar(select(func.count()).select_from(Agent)) == 1
            assert session.scalar(select(func.count()).select_from(SyntheticResource)) == 5

            events = list(session.scalars(select(AuditEvent)).all())
            assert len(events) == 3
            assert {e.decision for e in events} == {"allow", "block", "review"}
            assert all(e.executed is False for e in events)
    finally:
        engine.dispose()


def test_seed_refuses_production_and_requires_opt_in(tmp_path: Path) -> None:
    engine = create_engine_from_url(f"sqlite:///{tmp_path / 'seed_guard.db'}")
    init_db(engine)
    session_factory = create_session_factory(engine)

    try:
        with session_factory() as session:
            with pytest.raises(RuntimeError, match="production"):
                seed_demo_data(session, allow_seed=True, environment="production")

            with pytest.raises(RuntimeError, match="opt-in"):
                seed_demo_data(session, allow_seed=False, environment="development")
    finally:
        engine.dispose()
