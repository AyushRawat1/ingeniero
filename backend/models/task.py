from __future__ import annotations
from enum import Enum
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field
import uuid


class TaskStatus(str, Enum):
    QUEUED = "QUEUED"
    RUNNING = "RUNNING"
    AWAITING_APPROVAL = "AWAITING_APPROVAL"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    DONE = "DONE"
    FAILED = "FAILED"


class TaskSource(str, Enum):
    JIRA = "JIRA"
    MANUAL = "MANUAL"


class Task(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    status: TaskStatus = TaskStatus.QUEUED
    source: TaskSource = TaskSource.MANUAL

    # Jira
    jira_ticket_id: Optional[str] = None
    jira_ticket_url: Optional[str] = None

    # GitHub
    repo_url: str
    branch_name: Optional[str] = None
    pr_url: Optional[str] = None
    pr_number: Optional[int] = None

    # Owner
    user_id: str

    # Agent output
    logs: list[str] = Field(default_factory=list)
    diff_summary: Optional[str] = None
    error: Optional[str] = None

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        use_enum_values = True


class TaskCreate(BaseModel):
    title: str
    description: str
    repo_url: str
    jira_ticket_id: Optional[str] = None
    jira_ticket_url: Optional[str] = None


class TaskUpdate(BaseModel):
    status: Optional[TaskStatus] = None
    branch_name: Optional[str] = None
    pr_url: Optional[str] = None
    pr_number: Optional[int] = None
    logs: Optional[list[str]] = None
    diff_summary: Optional[str] = None
    error: Optional[str] = None
