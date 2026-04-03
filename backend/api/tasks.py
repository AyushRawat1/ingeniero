from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, Query
from sse_starlette.sse import EventSourceResponse

from api.auth import get_current_user
from config import settings
from database import get_db
from models.task import Task, TaskCreate, TaskStatus
from worker.tasks import run_agent_task

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _clean(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


# ── CRUD ──────────────────────────────────────────────────────────────────────

@router.post("/", response_model=Task)
async def create_task(body: TaskCreate, user_id: str = Depends(get_current_user)):
    db = get_db()
    task = Task(
        title=body.title,
        description=body.description,
        repo_url=body.repo_url,
        jira_ticket_id=body.jira_ticket_id,
        jira_ticket_url=body.jira_ticket_url,
        user_id=user_id,
    )
    await db.tasks.insert_one(task.model_dump())
    # Dispatch to Celery worker
    run_agent_task.apply_async(args=[task.id], queue="agent")
    return task


@router.get("/")
async def list_tasks(
    status: str | None = Query(None),
    user_id: str = Depends(get_current_user),
):
    db = get_db()
    query: dict = {"user_id": user_id}
    if status:
        query["status"] = status
    cursor = db.tasks.find(query, {"_id": 0}).sort("created_at", -1).limit(100)
    return [_clean(doc) async for doc in cursor]


@router.get("/{task_id}")
async def get_task(task_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    doc = await db.tasks.find_one({"id": task_id, "user_id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Task not found")
    return _clean(doc)


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    result = await db.tasks.delete_one({"id": task_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")


# ── SSE log streaming ─────────────────────────────────────────────────────────

@router.get("/{task_id}/logs")
async def stream_logs(task_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    task_doc = await db.tasks.find_one({"id": task_id, "user_id": user_id}, {"logs": 1, "status": 1})
    if not task_doc:
        raise HTTPException(status_code=404, detail="Task not found")

    existing_logs: list[str] = task_doc.get("logs", [])
    current_status: str = task_doc.get("status", "")

    async def event_generator():
        # 1 — Replay existing logs first
        for line in existing_logs:
            yield {"data": json.dumps({"log": line})}
            await asyncio.sleep(0)

        # 2 — If task is already terminal, send done and stop
        terminal = {TaskStatus.DONE, TaskStatus.FAILED, TaskStatus.AWAITING_APPROVAL,
                    TaskStatus.APPROVED, TaskStatus.REJECTED}
        if current_status in {s.value for s in terminal}:
            yield {"data": json.dumps({"done": True, "status": current_status})}
            return

        # 3 — Subscribe to Redis pubsub for live updates
        r = aioredis.from_url(settings.redis_url, decode_responses=True)
        pubsub = r.pubsub()
        await pubsub.subscribe(f"task:{task_id}:logs")

        try:
            async for message in pubsub.listen():
                if message["type"] != "message":
                    continue
                data = json.loads(message["data"])
                yield {"data": json.dumps(data)}
                if data.get("done"):
                    break
        finally:
            await pubsub.unsubscribe(f"task:{task_id}:logs")
            await r.aclose()

    return EventSourceResponse(event_generator())


# ── Approval / Rejection ──────────────────────────────────────────────────────

@router.post("/{task_id}/approve")
async def approve_task(task_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    task_doc = await db.tasks.find_one({"id": task_id, "user_id": user_id})
    if not task_doc:
        raise HTTPException(status_code=404, detail="Task not found")
    if task_doc["status"] != TaskStatus.AWAITING_APPROVAL:
        raise HTTPException(status_code=400, detail="Task is not awaiting approval")

    # Merge the PR
    if task_doc.get("pr_number"):
        try:
            user_doc = await db.users.find_one({"id": user_id})
            github_token = (user_doc or {}).get("github_token") or settings.github_token
            from integrations.github_client import GitHubClient
            from worker.tasks import _repo_full_name
            gh = GitHubClient(github_token)
            gh.merge_pr(_repo_full_name(task_doc["repo_url"]), task_doc["pr_number"])
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"PR merge failed: {e}")

    # Update Jira to Done
    if task_doc.get("jira_ticket_id"):
        try:
            user_doc = await db.users.find_one({"id": user_id})
            jira_url = (user_doc or {}).get("jira_url") or settings.jira_url
            jira_email = (user_doc or {}).get("jira_email") or settings.jira_email
            jira_token = (user_doc or {}).get("jira_token") or settings.jira_api_token
            if jira_url and jira_email and jira_token:
                from integrations.jira_client import JiraClient
                jira = JiraClient(jira_url, jira_email, jira_token)
                jira.transition_to_done(task_doc["jira_ticket_id"])
        except Exception:
            pass  # Jira update is best-effort

    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {"status": TaskStatus.APPROVED, "updated_at": datetime.now(timezone.utc)}},
    )
    return {"ok": True}


@router.post("/{task_id}/reject")
async def reject_task(task_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    task_doc = await db.tasks.find_one({"id": task_id, "user_id": user_id})
    if not task_doc:
        raise HTTPException(status_code=404, detail="Task not found")
    if task_doc["status"] != TaskStatus.AWAITING_APPROVAL:
        raise HTTPException(status_code=400, detail="Task is not awaiting approval")

    # Close the PR
    if task_doc.get("pr_number"):
        try:
            user_doc = await db.users.find_one({"id": user_id})
            github_token = (user_doc or {}).get("github_token") or settings.github_token
            from integrations.github_client import GitHubClient
            from worker.tasks import _repo_full_name
            gh = GitHubClient(github_token)
            gh.close_pr(_repo_full_name(task_doc["repo_url"]), task_doc["pr_number"])
            gh.add_pr_comment(
                _repo_full_name(task_doc["repo_url"]),
                task_doc["pr_number"],
                "❌ This PR was rejected in Ingeniero.",
            )
        except Exception:
            pass

    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {"status": TaskStatus.REJECTED, "updated_at": datetime.now(timezone.utc)}},
    )
    return {"ok": True}
