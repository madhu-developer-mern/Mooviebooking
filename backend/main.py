from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from common.config import settings
from common.database import close_mongo_connection, connect_to_mongo, mongo_state
from services.auth_service.router import router as auth_router
from services.booking_service.router import router as booking_router
from services.booking_service.seed import seed_movie_catalog
from services.home_service.router import router as home_router
from services.payment_service.router import router as payment_router
from services.profile_service.router import router as profile_router

app = FastAPI(
    title="Super Booking Microservices API",
    version="1.0.0",
    description=(
        "Microservice-style API for auth, home, railway/bus/movie bookings, payments, and profile."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    await connect_to_mongo()
    db = mongo_state.db
    if db is None:
        raise RuntimeError("MongoDB connection not initialized.")

    await db.users.create_index("email", unique=True)
    await db.railway_bookings.create_index([("user_id", 1), ("created_at", -1)])
    await db.bus_bookings.create_index([("user_id", 1), ("created_at", -1)])
    await db.movie_bookings.create_index([("user_id", 1), ("created_at", -1)])
    await db.movie_shows.create_index("show_time")
    await db.movie_seats.create_index([("show_id", 1), ("seat_no", 1)], unique=True)
    await db.payments.create_index([("user_id", 1), ("created_at", -1)])

    await seed_movie_catalog(db)


@app.on_event("shutdown")
async def shutdown_event():
    await close_mongo_connection()


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "api-gateway"}


app.include_router(auth_router)
app.include_router(home_router)
app.include_router(booking_router)
app.include_router(payment_router)
app.include_router(profile_router)
