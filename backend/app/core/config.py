from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "AgentGuard API"
    app_version: str = "0.1.0"
    environment: str = "development"
    log_level: str = "INFO"
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/agentguard"
    cors_origins: list[str] = ["http://localhost:3000"]
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    auth_timeout_seconds: float = 5.0
    allow_demo_mode: bool = False
    allow_demo_seed: bool = False
    demo_workspace_id: str = "demo-workspace"
    demo_user_id: str = "demo-user"
    demo_agent_id: str = "demo-agent"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
