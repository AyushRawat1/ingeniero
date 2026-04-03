from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from api.auth import get_current_user
from config import settings
from database import get_db

router = APIRouter(prefix="/repos", tags=["repos"])


class RepoRegister(BaseModel):
    repo_url: str
    full_name: str
    default_branch: str = "main"


@router.get("/")
async def list_repos(user_id: str = Depends(get_current_user)):
    db = get_db()
    cursor = db.repos.find({"user_id": user_id}, {"_id": 0})
    return [doc async for doc in cursor]


@router.get("/github")
async def list_github_repos(user_id: str = Depends(get_current_user)):
    """Fetch repos directly from GitHub API using the user's token."""
    db = get_db()
    user_doc = await db.users.find_one({"id": user_id})
    github_token = (user_doc or {}).get("github_token") or settings.github_token
    if not github_token:
        raise HTTPException(status_code=400, detail="No GitHub token configured")
    github_username = (user_doc or {}).get("github_username")
    if not github_username:
        raise HTTPException(status_code=400, detail="No GitHub username found")
    from integrations.github_client import GitHubClient
    gh = GitHubClient(github_token)
    return gh.list_repos(github_username)


@router.post("/")
async def register_repo(body: RepoRegister, user_id: str = Depends(get_current_user)):
    db = get_db()
    doc = {
        "id": f"{user_id}_{body.full_name.replace('/', '_')}",
        "user_id": user_id,
        "repo_url": body.repo_url,
        "full_name": body.full_name,
        "default_branch": body.default_branch,
        "created_at": datetime.now(timezone.utc),
    }
    await db.repos.update_one(
        {"user_id": user_id, "full_name": body.full_name},
        {"$set": doc},
        upsert=True,
    )
    return doc


@router.delete("/{repo_id}", status_code=204)
async def delete_repo(repo_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    result = await db.repos.delete_one({"id": repo_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Repo not found")
