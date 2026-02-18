import datetime as dt


async def seed_movie_catalog(db):
    existing = await db.movie_shows.count_documents({})
    if existing > 0:
        return

    base_time = dt.datetime.utcnow().replace(minute=0, second=0, microsecond=0)
    shows = [
        {
            "movie": "Interstellar Re-Run",
            "theater": "Galaxy Screens",
            "city": "Hyderabad",
            "show_time": base_time + dt.timedelta(hours=4),
            "price": 240,
            "language": "English",
        },
        {
            "movie": "Kalki 2898 AD",
            "theater": "INOX Mega Mall",
            "city": "Hyderabad",
            "show_time": base_time + dt.timedelta(days=1, hours=2),
            "price": 280,
            "language": "Telugu",
        },
        {
            "movie": "Dune: Part Two",
            "theater": "PVR Icon",
            "city": "Bengaluru",
            "show_time": base_time + dt.timedelta(days=1, hours=5),
            "price": 310,
            "language": "English",
        },
    ]

    inserted = await db.movie_shows.insert_many(shows)

    seat_docs = []
    premium_rows = {"A", "B"}
    for show_id in inserted.inserted_ids:
        for row in ["A", "B", "C", "D", "E"]:
            for seat in range(1, 11):
                seat_no = f"{row}{seat:02d}"
                seat_docs.append(
                    {
                        "show_id": show_id,
                        "seat_no": seat_no,
                        "row_label": row,
                        "seat_type": "Premium" if row in premium_rows else "Regular",
                        "status": "available",
                    }
                )

    if seat_docs:
        await db.movie_seats.insert_many(seat_docs)
