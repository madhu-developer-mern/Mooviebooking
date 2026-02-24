from bson import ObjectId
from fastapi import APIRouter, Depends

from common.auth import get_current_user
from common.database import get_db

router = APIRouter(prefix="/home", tags=["home-service"])

BANNER_IMAGES = [
    "https://assets-in-gm.bmscdn.com/promotions/cms/creatives/1771239321670_themessiexperienceindianewcreativedesktop.jpg",
    "https://assets-in-gm.bmscdn.com/promotions/cms/creatives/1771328989707_popdesktop.jpg",
    "https://assets-in-gm.bmscdn.com/promotions/cms/creatives/1769517394043_bengaluru1240x300compressed.jpg",
    "https://assets-in-gm.bmscdn.com/promotions/cms/creatives/1768989621137_bengaluruscorpionsdesktop.jpg",
]


@router.get("/menu")
async def get_menu(current_user=Depends(get_current_user)):
    return {
        "user": current_user,
        "items": [
            {"key": "home", "label": "Home"},
            {"key": "railway", "label": "Railway Booking"},
            {"key": "bus", "label": "Bus Booking"},
            {"key": "movie", "label": "Movie Booking"},
            {"key": "payments", "label": "Payments"},
            {"key": "profile", "label": "Profile"},
        ],
    }


@router.get("/banners")
async def get_home_banners():
    return {
        "title": "Home Page Banners",
        "images": BANNER_IMAGES,
    }


@router.get("/dashboard")
async def get_dashboard(current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])

    railway_count = await db.railway_bookings.count_documents({"user_id": user_id})
    bus_count = await db.bus_bookings.count_documents({"user_id": user_id})
    movie_count = await db.movie_bookings.count_documents({"user_id": user_id})
    payment_count = await db.payments.count_documents({"user_id": user_id})

    latest_movie_cursor = db.movie_bookings.find({"user_id": user_id}).sort("created_at", -1).limit(3)
    latest_movies = []
    async for item in latest_movie_cursor:
        latest_movies.append(
            {
                "movie": item.get("movie"),
                "theater": item.get("theater"),
                "show_time": item.get("show_time"),
                "amount": item.get("amount"),
                "status": item.get("status"),
            }
        )

    return {
        "counts": {
            "railway_bookings": railway_count,
            "bus_bookings": bus_count,
            "movie_bookings": movie_count,
            "payments": payment_count,
        },
        "latest_movie_bookings": latest_movies,
    }
