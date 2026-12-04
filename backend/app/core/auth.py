from __future__ import annotations

from typing import Annotated, Protocol

import httpx
from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel, ConfigDict

from app.core.config import get_settings


class AuthenticatedUser(BaseModel):
    """Verified user identity extracted from a Bearer token."""

    model_config = ConfigDict(frozen=True)

    user_id: str
    email: str | None = None


class AuthProvider(Protocol):
    """Interface for verifying Bearer tokens."""

    def verify_token(self, token: str) -> AuthenticatedUser:
        """Verify a raw Bearer token and return the authenticated user."""
        ...


class SupabaseAuthProvider:
    """Production auth provider verifying JWTs via Supabase Auth API."""

    def __init__(self, supabase_url: str, supabase_anon_key: str, timeout: float = 5.0) -> None:
        self._supabase_url = supabase_url.rstrip("/")
        self._supabase_anon_key = supabase_anon_key
        self._timeout = timeout

    def verify_token(self, token: str) -> AuthenticatedUser:
        if not self._supabase_url or not self._supabase_anon_key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication provider is not configured.",
            )

        url = f"{self._supabase_url}/auth/v1/user"
        headers = {
            "Authorization": f"Bearer {token}",
            "apikey": self._supabase_anon_key,
        }

        try:
            with httpx.Client(timeout=self._timeout) as client:
                response = client.get(url, headers=headers)
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication service unavailable.",
            ) from exc

        if response.status_code != status.HTTP_200_OK:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        payload = response.json()
        user_id = payload.get("id")
        if not isinstance(user_id, str) or not user_id.strip():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token payload.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        email = payload.get("email")
        return AuthenticatedUser(
            user_id=user_id.strip(),
            email=email if isinstance(email, str) else None,
        )


def get_auth_provider() -> AuthProvider:
    """Return the configured production authentication provider."""
    settings = get_settings()
    return SupabaseAuthProvider(
        supabase_url=settings.supabase_url,
        supabase_anon_key=settings.supabase_anon_key,
        timeout=settings.auth_timeout_seconds,
    )


def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    auth_provider: Annotated[AuthProvider, Depends(get_auth_provider)] = ...,  # type: ignore[assignment]
) -> AuthenticatedUser:
    """Extract and verify the Bearer token, or use dev-only demo user when explicitly enabled."""
    if authorization is None:
        settings = get_settings()
        if (
            settings.environment.strip().lower() == "development"
            and settings.allow_demo_mode
        ):
            return AuthenticatedUser(
                user_id=settings.demo_user_id,
                email="demo-local@agentguard.local",
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return auth_provider.verify_token(token)
