import os
from dataclasses import dataclass

import certifi
from fastapi import HTTPException
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from .config import settings


@dataclass
class MongoState:
    client: AsyncIOMotorClient | None = None
    db: AsyncIOMotorDatabase | None = None


mongo_state = MongoState()


async def connect_to_mongo() -> None:
    if mongo_state.client is not None:
        return

    tls_ca_file = settings.mongo_tls_ca_file
    if not os.path.isabs(tls_ca_file):
        tls_ca_file = os.path.join(os.path.dirname(__file__), "..", tls_ca_file)
        tls_ca_file = os.path.abspath(tls_ca_file)
    if not os.path.exists(tls_ca_file):
        tls_ca_file = certifi.where()

    mongo_state.client = AsyncIOMotorClient(
        settings.mongo_uri,
        tls=True,
        tlsCAFile=tls_ca_file,
    )
    await mongo_state.client.admin.command("ping")
    mongo_state.db = mongo_state.client[settings.mongo_db_name]


async def close_mongo_connection() -> None:
    if mongo_state.client is not None:
        mongo_state.client.close()
    mongo_state.client = None
    mongo_state.db = None


async def get_db() -> AsyncIOMotorDatabase:
    if mongo_state.db is None:
        raise HTTPException(status_code=500, detail="Database is not initialized.")
    return mongo_state.db
