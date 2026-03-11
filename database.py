"""
Async MongoDB connection using Motor.
"""

import certifi
from motor.motor_asyncio import AsyncIOMotorClient
from config import settings

client: AsyncIOMotorClient = None
db = None


async def connect_db():
    """Initialize MongoDB connection."""
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URI, tlsCAFile=certifi.where())
    db = client[settings.DATABASE_NAME]

    # Create indexes for fast lookups
    await db.questions.create_index("topic")
    await db.questions.create_index("difficulty")
    await db.user_sessions.create_index("session_id", unique=True)
    await db.user_sessions.create_index("user_id")

    print(f"[DB] Connected to MongoDB — database: {settings.DATABASE_NAME}")


async def close_db():
    """Close MongoDB connection."""
    global client
    if client:
        client.close()
        print("[DB] Connection closed.")


def get_questions_collection():
    return db.questions


def get_sessions_collection():
    return db.user_sessions
