from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Return service health metadata."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": "agentguard-api",
        "version": settings.app_version,
        "environment": settings.environment,
    }
