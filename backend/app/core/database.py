from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base class for SQLAlchemy ORM models."""


def create_engine_from_url(database_url: str) -> Engine:
    """Create a SQLAlchemy engine for PostgreSQL or test SQLite."""
    connect_args: dict[str, object] = {}
    if database_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    return create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create a configured SQLAlchemy sessionmaker."""
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


_default_engine: Engine | None = None
_default_session_factory: sessionmaker[Session] | None = None


def get_session_factory() -> sessionmaker[Session]:
    """Return lazily initialized default sessionmaker."""
    global _default_engine, _default_session_factory
    if _default_session_factory is None:
        settings = get_settings()
        _default_engine = create_engine_from_url(settings.database_url)
        _default_session_factory = create_session_factory(_default_engine)
    return _default_session_factory


def init_db(engine: Engine | None = None) -> None:
    """Initialize database tables."""
    target_engine = engine
    if target_engine is None:
        get_session_factory()
        target_engine = _default_engine
    if target_engine is not None:
        Base.metadata.create_all(bind=target_engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session."""
    session_factory = get_session_factory()
    session = session_factory()
    try:
        yield session
    finally:
        session.close()
