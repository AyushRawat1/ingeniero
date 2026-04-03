from __future__ import annotations
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field
import uuid


class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: Optional[str] = None
    github_id: Optional[str] = None
    github_username: Optional[str] = None
    github_token: Optional[str] = None   # stored encrypted in production

    # Jira credentials (per-user override)
    jira_url: Optional[str] = None
    jira_email: Optional[str] = None
    jira_token: Optional[str] = None     # stored encrypted in production

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCreate(BaseModel):
    email: Optional[str] = None
    github_id: Optional[str] = None
    github_username: Optional[str] = None
    github_token: Optional[str] = None


class UserUpdate(BaseModel):
    jira_url: Optional[str] = None
    jira_email: Optional[str] = None
    jira_token: Optional[str] = None
    github_token: Optional[str] = None
