from __future__ import annotations

from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pydantic import BaseModel

from config import settings
from database import get_db
from models.user import User, UserCreate, UserUpdate

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token", auto_error=False)


# ── JWT helpers ───────────────────────────────────────────────────────────────

def _create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=settings.jwt_expiry_hours)
    return jwt.encode(
        {"sub": user_id, "exp": expire},
        settings.jwt_secret,
        algorithm="HS256",
    )


async def get_current_user(token: str = Depends(oauth2_scheme)) -> str:
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


# ── GitHub OAuth ──────────────────────────────────────────────────────────────

class GitHubCallbackRequest(BaseModel):
    code: str


@router.post("/github")
async def github_callback(body: GitHubCallbackRequest):
    """Exchange GitHub OAuth code for access token, upsert user, return JWT."""
    # Exchange code for GitHub token
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            "https://github.com/login/oauth/access_token",
            json={
                "client_id": settings.github_client_id,
                "client_secret": settings.github_client_secret,
                "code": body.code,
            },
            headers={"Accept": "application/json"},
        )
        token_data = token_resp.json()

    github_token = token_data.get("access_token")
    if not github_token:
        raise HTTPException(status_code=400, detail="GitHub OAuth failed")

    # Get GitHub user info
    async with httpx.AsyncClient() as client:
        user_resp = await client.get(
            "https://api.github.com/user",
            headers={"Authorization": f"Bearer {github_token}"},
        )
        gh_user = user_resp.json()

    github_id = str(gh_user["id"])
    db = get_db()

    existing = await db.users.find_one({"github_id": github_id})
    if existing:
        await db.users.update_one(
            {"github_id": github_id},
            {"$set": {"github_token": github_token, "github_username": gh_user["login"],
                      "updated_at": datetime.now(timezone.utc)}},
        )
        user_id = existing["id"]
    else:
        user = User(
            github_id=github_id,
            github_username=gh_user["login"],
            email=gh_user.get("email"),
            github_token=github_token,
        )
        await db.users.insert_one(user.model_dump())
        user_id = user.id

    return {"token": _create_token(user_id), "github_username": gh_user["login"]}


# ── Current user ──────────────────────────────────────────────────────────────

@router.get("/me")
async def get_me(user_id: str = Depends(get_current_user)):
    db = get_db()
    user = await db.users.find_one({"id": user_id}, {"github_token": 0, "jira_token": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.pop("_id", None)
    return user


class IntegrationsUpdate(BaseModel):
    jira_url: str | None = None
    jira_email: str | None = None
    jira_token: str | None = None
    github_token: str | None = None


@router.put("/me/integrations")
async def update_integrations(body: IntegrationsUpdate, user_id: str = Depends(get_current_user)):
    db = get_db()
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    update["updated_at"] = datetime.now(timezone.utc)
    await db.users.update_one({"id": user_id}, {"$set": update})
    return {"ok": True}
