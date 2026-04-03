from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Anthropic
    anthropic_api_key: str = ""

    # GitHub
    github_token: str = ""
    github_client_id: str = ""
    github_client_secret: str = ""
    github_webhook_secret: str = ""

    # Jira
    jira_url: str = ""
    jira_email: str = ""
    jira_api_token: str = ""
    jira_bot_email: str = "ingeniero-bot@yourcompany.com"

    # MongoDB
    mongo_uri: str = "mongodb://mongo:27017"
    mongo_db: str = "ingeniero"

    # Redis
    redis_url: str = "redis://redis:6379/0"

    # Auth
    jwt_secret: str = "change-me-in-production"
    jwt_expiry_hours: int = 24

    # Agent
    workspace_dir: str = "/tmp/ingeniero-workspaces"
    claude_model: str = "claude-opus-4-5"
    max_agent_steps: int = 40

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
