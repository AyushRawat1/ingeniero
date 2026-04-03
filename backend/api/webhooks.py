from __future__ import annotations

import hashlib
import hmac
import json

from fastapi import APIRouter, Header, HTTPException, Request

from config import settings
from database import get_db
from models.task import Task, TaskSource
from worker.tasks import run_agent_task

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


# ── Jira Webhook ──────────────────────────────────────────────────────────────

@router.post("/jira")
async def jira_webhook(request: Request):
    """
    Receives Jira webhooks. When a ticket is assigned to the bot email
    (JIRA_BOT_EMAIL), automatically creates and queues an Ingeniero task.

    Configure in Jira: Project Settings → Webhooks → point to {API_URL}/webhooks/jira
    Events: Issue Updated, Issue Created
    """
    body = await request.json()
    event = body.get("webhookEvent", "")

    # Only handle issue-level events
    if "issue" not in event:
        return {"ok": True, "skipped": "not an issue event"}

    issue = body.get("issue", {})
    fields = issue.get("fields", {})
    assignee = fields.get("assignee") or {}
    assignee_email = assignee.get("emailAddress", "")

    # Only act when assigned to the bot account
    if assignee_email.lower() != settings.jira_bot_email.lower():
        return {"ok": True, "skipped": "not assigned to bot"}

    ticket_key = issue.get("key", "")
    summary = fields.get("summary", "No summary")
    description = fields.get("description", "") or ""
    jira_url = f"{settings.jira_url}/browse/{ticket_key}"

    # Find the user who owns these Jira credentials (match by jira_url)
    db = get_db()
    user_doc = await db.users.find_one({"jira_url": {"$regex": settings.jira_url, "$options": "i"}})

    # Fall back to first admin user
    if not user_doc:
        user_doc = await db.users.find_one({})

    if not user_doc:
        raise HTTPException(status_code=500, detail="No users found to own this task")

    # Check if task for this ticket already exists
    existing = await db.tasks.find_one({"jira_ticket_id": ticket_key})
    if existing:
        return {"ok": True, "skipped": "task already exists", "task_id": existing["id"]}

    # Find a registered repo for this user (pick first one)
    repo_doc = await db.repos.find_one({"user_id": user_doc["id"]})
    if not repo_doc:
        return {"ok": False, "error": "No repos registered for user"}

    task = Task(
        title=f"[{ticket_key}] {summary}",
        description=f"Jira Ticket: {ticket_key}\n\n{description}",
        repo_url=repo_doc["repo_url"],
        jira_ticket_id=ticket_key,
        jira_ticket_url=jira_url,
        source=TaskSource.JIRA,
        user_id=user_doc["id"],
    )
    await db.tasks.insert_one(task.model_dump())
    run_agent_task.apply_async(args=[task.id], queue="agent")

    return {"ok": True, "task_id": task.id, "ticket": ticket_key}


# ── GitHub Webhook (future: handle PR review comments) ────────────────────────

@router.post("/github")
async def github_webhook(
    request: Request,
    x_hub_signature_256: str = Header(None),
    x_github_event: str = Header(None),
):
    body_bytes = await request.body()

    # Validate signature
    if settings.github_webhook_secret:
        expected = "sha256=" + hmac.new(
            settings.github_webhook_secret.encode(),
            body_bytes,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, x_hub_signature_256 or ""):
            raise HTTPException(status_code=401, detail="Invalid webhook signature")

    # Placeholder — handle PR review comments to trigger re-runs in future
    return {"ok": True, "event": x_github_event}
