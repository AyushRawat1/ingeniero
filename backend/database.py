from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from config import settings

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


def get_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.mongo_uri)
    return _client


def get_db() -> AsyncIOMotorDatabase:
    global _db
    if _db is None:
        _db = get_client()[settings.mongo_db]
    return _db


async def init_db() -> None:
    db = get_db()

    # Tasks indexes
    await db.tasks.create_index("status")
    await db.tasks.create_index("user_id")
    await db.tasks.create_index([("created_at", -1)])
    await db.tasks.create_index("jira_ticket_id", sparse=True)

    # Users indexes
    await db.users.create_index("email", unique=True, sparse=True)
    await db.users.create_index("github_id", unique=True, sparse=True)

    # Repos indexes
    await db.repos.create_index("user_id")
    await db.repos.create_index([("user_id", 1), ("full_name", 1)], unique=True)
