from __future__ import annotations

import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.auth import router as auth_router
from api.repos import router as repos_router
from api.tasks import router as tasks_router
from api.webhooks import router as webhooks_router
from config import settings
from database import init_db

app = FastAPI(
    title="Ingeniero API",
    description="Autonomous coding agent — powered by Claude",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(repos_router)
app.include_router(webhooks_router)


@app.on_event("startup")
async def startup():
    await init_db()
    os.makedirs(settings.workspace_dir, exist_ok=True)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
    )
