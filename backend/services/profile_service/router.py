from bson import ObjectId
from fastapi import APIRouter, Depends

from common.auth import get_current_user
from common.database import get_db

from .schemas import ProfileUpdate

router = APIRouter(prefix="/profile", tags=["profile-service"])


@router.get("")
async def get_profile(current_user=Depends(get_current_user)):
    return current_user


@router.put("")
async def update_profile(payload: ProfileUpdate, current_user=Depends(get_current_user), db=Depends(get_db)):
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()

    if updates:
        await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$set": updates})
        current_user.update(updates)

    return current_user
