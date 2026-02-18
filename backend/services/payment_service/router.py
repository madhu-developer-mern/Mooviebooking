import random
import string
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status

from common.auth import get_current_user
from common.database import get_db
from common.serializers import serialize_document

from .schemas import PaymentCreate

router = APIRouter(prefix="/payments", tags=["payment-service"])


def _payment_ref() -> str:
    random_bits = "".join(random.choices(string.ascii_uppercase + string.digits, k=10))
    return f"PAY{random_bits}"


@router.post("")
async def create_payment(payload: PaymentCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])
    collection_map = {
        "railway": db.railway_bookings,
        "bus": db.bus_bookings,
        "movie": db.movie_bookings,
    }
    booking_collection = collection_map[payload.booking_type]

    try:
        booking_obj_id = ObjectId(payload.booking_id)
    except InvalidId as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid booking id.") from exc

    booking = await booking_collection.find_one({"_id": booking_obj_id, "user_id": user_id})
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

    if booking.get("status") == "paid":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking is already paid.")

    payment_doc = {
        "user_id": user_id,
        "booking_type": payload.booking_type,
        "booking_id": booking_obj_id,
        "amount": booking["amount"],
        "method": payload.method.strip(),
        "status": "success",
        "transaction_ref": _payment_ref(),
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db.payments.insert_one(payment_doc)
    payment_doc["_id"] = inserted.inserted_id

    await booking_collection.update_one({"_id": booking_obj_id}, {"$set": {"status": "paid"}})
    return serialize_document(payment_doc)


@router.get("")
async def list_payments(current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])
    cursor = db.payments.find({"user_id": user_id}).sort("created_at", -1)
    data = []
    async for payment in cursor:
        data.append(serialize_document(payment))
    return data
