import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from common.auth import get_current_user
from common.config import settings
from common.database import get_db
from common.security import create_access_token, hash_password, verify_password
from common.serializers import serialize_document

from .schemas import LoginRequest, RegisterRequest

router = APIRouter(prefix="/auth", tags=["auth-service"])
logger = logging.getLogger("auth-service")


@router.post("/register")
async def register_user(payload: RegisterRequest, db=Depends(get_db)):
    email = payload.email.strip().lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered.")

    user_doc = {
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "phone": "",
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db.users.insert_one(user_doc)
    user_doc["_id"] = inserted.inserted_id
    token = create_access_token(str(inserted.inserted_id))

    user_payload = serialize_document(user_doc)
    user_payload.pop("password_hash", None)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_payload,
    }


@router.post("/login")
async def login_user(payload: LoginRequest, db=Depends(get_db)):
    email = payload.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(str(user["_id"]))
    logger.info(
        "Login success: email=%s db_name=%s mongo_uri_env=%s mongo_uri=%s",
        email,
        settings.mongo_db_name,
        "MONGO_URI",
        settings.mongo_uri,
    )
    user_payload = serialize_document(user)
    user_payload.pop("password_hash", None)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_payload,
    }


@router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    return current_user
