import random
import string
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status

from common.auth import get_current_user
from common.database import get_db
from common.serializers import serialize_document

from .realtime import realtime_hub
from .schemas import BusBookingCreate, MovieBookingCreate, RailwayBookingCreate

router = APIRouter(prefix="/bookings", tags=["booking-service"])


def _generate_ref(prefix: str, length: int = 8) -> str:
    token = "".join(random.choices(string.ascii_uppercase + string.digits, k=length))
    return f"{prefix}{token}"


@router.post("/railway")
async def create_railway_booking(payload: RailwayBookingCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    fare_map = {
        "sleeper": 450,
        "ac3": 900,
        "ac2": 1200,
        "ac1": 1800,
    }
    seat_class = payload.seat_class.lower()
    fare = fare_map.get(seat_class, 650)
    amount = fare * payload.seats

    booking_doc = {
        "user_id": ObjectId(current_user["id"]),
        "from_city": payload.from_city.strip(),
        "to_city": payload.to_city.strip(),
        "travel_date": payload.travel_date.isoformat(),
        "seat_class": payload.seat_class.strip(),
        "seats": payload.seats,
        "amount": amount,
        "pnr": _generate_ref("PNR"),
        "status": "unpaid",
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db.railway_bookings.insert_one(booking_doc)
    booking_doc["_id"] = inserted.inserted_id
    return serialize_document(booking_doc)


@router.get("/railway")
async def list_railway_bookings(current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])
    cursor = db.railway_bookings.find({"user_id": user_id}).sort("created_at", -1)
    data = []
    async for item in cursor:
        data.append(serialize_document(item))
    return data


@router.post("/bus")
async def create_bus_booking(payload: BusBookingCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    amount = payload.seats * 320
    booking_doc = {
        "user_id": ObjectId(current_user["id"]),
        "operator": payload.operator.strip(),
        "from_city": payload.from_city.strip(),
        "to_city": payload.to_city.strip(),
        "travel_date": payload.travel_date.isoformat(),
        "seats": payload.seats,
        "amount": amount,
        "ticket_no": _generate_ref("BUS"),
        "status": "unpaid",
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db.bus_bookings.insert_one(booking_doc)
    booking_doc["_id"] = inserted.inserted_id
    return serialize_document(booking_doc)


@router.get("/bus")
async def list_bus_bookings(current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])
    cursor = db.bus_bookings.find({"user_id": user_id}).sort("created_at", -1)
    data = []
    async for item in cursor:
        data.append(serialize_document(item))
    return data


@router.get("/movie/shows")
async def list_movie_shows(db=Depends(get_db)):
    shows_cursor = db.movie_shows.find({}).sort("show_time", 1)
    shows = []
    async for show in shows_cursor:
        show_data = serialize_document(show)
        show_id = show["_id"]
        show_data["available_seats"] = await db.movie_seats.count_documents(
            {"show_id": show_id, "status": "available"}
        )
        shows.append(show_data)
    return shows


@router.get("/movie/shows/{show_id}/seats")
async def list_movie_show_seats(show_id: str, db=Depends(get_db)):
    try:
        show_obj_id = ObjectId(show_id)
    except InvalidId as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid show id.") from exc

    show = await db.movie_shows.find_one({"_id": show_obj_id})
    if show is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Show not found.")

    cursor = db.movie_seats.find({"show_id": show_obj_id}).sort([("row_label", 1), ("seat_no", 1)])
    seats = []
    async for seat in cursor:
        seats.append(serialize_document(seat))
    return {
        "show": serialize_document(show),
        "seats": seats,
    }


@router.post("/movie")
async def create_movie_booking(payload: MovieBookingCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    try:
        show_obj_id = ObjectId(payload.show_id)
    except InvalidId as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid show id.") from exc

    show = await db.movie_shows.find_one({"_id": show_obj_id})
    if show is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Show not found.")

    seat_numbers = [seat.strip().upper() for seat in payload.seat_numbers]
    if len(set(seat_numbers)) != len(seat_numbers):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Duplicate seat numbers detected.")

    seats_cursor = db.movie_seats.find({"show_id": show_obj_id, "seat_no": {"$in": seat_numbers}})
    seat_docs = []
    async for seat_doc in seats_cursor:
        seat_docs.append(seat_doc)

    if len(seat_docs) != len(seat_numbers):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more seats are invalid.")

    unavailable = [seat["seat_no"] for seat in seat_docs if seat["status"] != "available"]
    if unavailable:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Seats already booked: {', '.join(sorted(unavailable))}",
        )

    update_result = await db.movie_seats.update_many(
        {
            "show_id": show_obj_id,
            "seat_no": {"$in": seat_numbers},
            "status": "available",
        },
        {"$set": {"status": "booked"}},
    )
    if update_result.modified_count != len(seat_numbers):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Seat availability changed. Refresh and try again.",
        )

    amount = float(show["price"]) * len(seat_numbers)
    booking_doc = {
        "user_id": ObjectId(current_user["id"]),
        "show_id": show_obj_id,
        "movie": show["movie"],
        "theater": show["theater"],
        "city": show["city"],
        "show_time": show["show_time"],
        "seat_numbers": sorted(seat_numbers),
        "amount": amount,
        "status": "unpaid",
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db.movie_bookings.insert_one(booking_doc)
    booking_doc["_id"] = inserted.inserted_id

    available_left = await db.movie_seats.count_documents({"show_id": show_obj_id, "status": "available"})
    await realtime_hub.broadcast(
        payload.show_id,
        {
            "event": "seats_updated",
            "show_id": payload.show_id,
            "booked_seats": sorted(seat_numbers),
            "available_seats": available_left,
        },
    )

    return serialize_document(booking_doc)


@router.get("/movie")
async def list_movie_bookings(current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = ObjectId(current_user["id"])
    cursor = db.movie_bookings.find({"user_id": user_id}).sort("created_at", -1)
    data = []
    async for item in cursor:
        data.append(serialize_document(item))
    return data


@router.websocket("/ws/movie/{show_id}")
async def movie_booking_realtime(show_id: str, websocket: WebSocket):
    await realtime_hub.connect(show_id, websocket)
    await websocket.send_json({"event": "connected", "show_id": show_id})
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await realtime_hub.disconnect(show_id, websocket)


# Location-based endpoints for state-wise movie display
@router.get("/locations/states")
async def get_all_states(db=Depends(get_db)):
    """Get all unique states with movie shows"""
    states = await db.movie_shows.distinct("state")
    return {"states": sorted(states)}


@router.get("/locations/cities")
async def get_all_cities(db=Depends(get_db)):
    """Get all unique cities with movie shows"""
    cities = await db.movie_shows.distinct("city")
    return {"cities": sorted(cities)}


@router.get("/locations/{state}/cities")
async def get_cities_by_state(state: str, db=Depends(get_db)):
    """Get all cities in a specific state"""
    cities = await db.movie_shows.distinct("city", {"state": state})
    return {"state": state, "cities": sorted(cities)}


@router.get("/movies/by-city/{city}")
async def get_movies_by_city(city: str, db=Depends(get_db)):
    """Get all shows available in a specific city, organized by movie"""
    shows_cursor = db.movie_shows.find({"city": city}).sort("show_time", 1)
    shows = []
    async for show in shows_cursor:
        show_data = serialize_document(show)
        show_id = show["_id"]
        show_data["available_seats"] = await db.movie_seats.count_documents(
            {"show_id": show_id, "status": "available"}
        )
        shows.append(show_data)
    
    # Organize by movie title
    movies_map = {}
    for show in shows:
        movie_title = show.get("movie_title", "Unknown")
        if movie_title not in movies_map:
            movies_map[movie_title] = {
                "movie_title": movie_title,
                "movie_poster": show.get("movie_poster", ""),
                "genre": show.get("genre", ""),
                "language": show.get("language", ""),
                "duration": show.get("duration", 0),
                "shows": []
            }
        movies_map[movie_title]["shows"].append(show)
    
    return {
        "city": city,
        "movies": list(movies_map.values()),
        "total_shows": len(shows)
    }


@router.get("/movies/by-state/{state}")
async def get_movies_by_state(state: str, db=Depends(get_db)):
    """Get all shows available in a specific state, organized by city and movie"""
    shows_cursor = db.movie_shows.find({"state": state}).sort(["city", "show_time"])
    shows = []
    async for show in shows_cursor:
        show_data = serialize_document(show)
        show_id = show["_id"]
        show_data["available_seats"] = await db.movie_seats.count_documents(
            {"show_id": show_id, "status": "available"}
        )
        shows.append(show_data)
    
    # Organize by city and movie
    cities_map = {}
    for show in shows:
        city = show.get("city", "Unknown")
        movie_title = show.get("movie_title", "Unknown")
        
        if city not in cities_map:
            cities_map[city] = {}
        if movie_title not in cities_map[city]:
            cities_map[city][movie_title] = {
                "movie_title": movie_title,
                "movie_poster": show.get("movie_poster", ""),
                "genre": show.get("genre", ""),
                "language": show.get("language", ""),
                "duration": show.get("duration", 0),
                "shows": []
            }
        cities_map[city][movie_title]["shows"].append(show)
    
    return {
        "state": state,
        "cities": cities_map,
        "total_shows": len(shows)
    }


@router.get("/movie/search")
async def search_movies(
    city: str = None, 
    state: str = None, 
    movie_title: str = None,
    language: str = None,
    db=Depends(get_db)
):
    """Search movies with multiple filters"""
    query = {}
    if city:
        query["city"] = city
    if state:
        query["state"] = state
    if movie_title:
        query["movie_title"] = {"$regex": movie_title, "$options": "i"}
    if language:
        query["language"] = language
    
    shows_cursor = db.movie_shows.find(query).sort("show_time", 1)
    shows = []
    async for show in shows_cursor:
        show_data = serialize_document(show)
        show_id = show["_id"]
        show_data["available_seats"] = await db.movie_seats.count_documents(
            {"show_id": show_id, "status": "available"}
        )
        shows.append(show_data)
    
    return {"filters": query, "shows": shows, "total_results": len(shows)}
