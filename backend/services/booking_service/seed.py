import datetime as dt


async def seed_movie_catalog(db):
    existing = await db.movie_shows.count_documents({})
    if existing > 0:
        return

    base_time = dt.datetime.utcnow().replace(minute=0, second=0, microsecond=0)
    
    # Comprehensive movie and theater data organized by state and city
    shows = [
        # BENGALURU (Karnataka)
        {
            "movie_title": "Pushpa 2: The Rise",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/pushpa-part-2-the-rule-et00356724-1734598734.jpg",
            "genre": "Action/Drama",
            "language": "Telugu",
            "duration": 200,
            "theater_name": "PVR Cinemas Orion Mall",
            "theater_address": "Orion Mall, 100 Feet Road, Koramangala, Bengaluru",
            "state": "Karnataka",
            "city": "Bengaluru",
            "screen": "Screen 1",
            "show_time": base_time + dt.timedelta(hours=14),
            "price": 310,
            "seats_total": 150,
        },
        {
            "movie_title": "Pushpa 2: The Rise",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/pushpa-part-2-the-rule-et00356724-1734598734.jpg",
            "genre": "Action/Drama",
            "language": "Telugu",
            "duration": 200,
            "theater_name": "INOX Forum Mall",
            "theater_address": "Forum Mall, White Field, Bengaluru",
            "state": "Karnataka",
            "city": "Bengaluru",
            "screen": "Screen 3",
            "show_time": base_time + dt.timedelta(hours=16),
            "price": 320,
            "seats_total": 160,
        },
        {
            "movie_title": "Article 370",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/article-370-et00356631-1737969068.jpg",
            "genre": "Political Drama",
            "language": "Hindi",
            "duration": 160,
            "theater_name": "PVR Phoenix Market City",
            "theater_address": "Phoenix Market City, Bangalore",
            "state": "Karnataka",
            "city": "Bengaluru",
            "screen": "Screen 2",
            "show_time": base_time + dt.timedelta(hours=18),
            "price": 280,
            "seats_total": 140,
        },
        # HYDERABAD (Telangana)
        {
            "movie_title": "Kalki 2898 AD",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/kalki-2898-ad-et00352373-1736339159.jpg",
            "genre": "Sci-Fi/Action",
            "language": "Telugu",
            "duration": 200,
            "theater_name": "INOX Hyderabad Cypress",
            "theater_address": "Cypress Square, Begumpet, Hyderabad",
            "state": "Telangana",
            "city": "Hyderabad",
            "screen": "Screen 1",
            "show_time": base_time + dt.timedelta(hours=15),
            "price": 280,
            "seats_total": 180,
        },
        {
            "movie_title": "Dune: Part Two",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/dune-part-two-et00339111-1714474435.jpg",
            "genre": "Sci-Fi/Adventure",
            "language": "English",
            "duration": 166,
            "theater_name": "PVR Cinemas Imax Hyderabad",
            "theater_address": "GVK One Mall, Filmnagar, Hyderabad",
            "state": "Telangana",
            "city": "Hyderabad",
            "screen": "IMAX Screen",
            "show_time": base_time + dt.timedelta(hours=17),
            "price": 320,
            "seats_total": 200,
        },
        {
            "movie_title": "Salaar Cease Fire",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/salaar-cease-fire-et00356849-1735135176.jpg",
            "genre": "Action",
            "language": "Kannada",
            "duration": 180,
            "theater_name": "Galaxy Screens Hyderabad",
            "theater_address": "Main Bazar, Secundrabad, Hyderabad",
            "state": "Telangana",
            "city": "Hyderabad",
            "screen": "Screen 2",
            "show_time": base_time + dt.timedelta(hours=19),
            "price": 250,
            "seats_total": 120,
        },
        # MUMBAI (Maharashtra)
        {
            "movie_title": "Bade Miyan Chote Miyan",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/bade-miyan-chote-miyan-et00351905-1724696988.jpg",
            "genre": "Action/Comedy",
            "language": "Hindi",
            "duration": 140,
            "theater_name": "PVR Cinemas Mumbai Central",
            "theater_address": "Mumbai Central, Fort, Mumbai",
            "state": "Maharashtra",
            "city": "Mumbai",
            "screen": "Screen 1",
            "show_time": base_time + dt.timedelta(hours=16),
            "price": 330,
            "seats_total": 170,
        },
        {
            "movie_title": "Sholay Cafe",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/sholay-et00349801-1714474398.jpg",
            "genre": "Drama",
            "language": "Hindi",
            "duration": 150,
            "theater_name": "INOX Insignia Mumbai",
            "theater_address": "Insignia, Dheeraj, Navi Mumbai",
            "state": "Maharashtra",
            "city": "Mumbai",
            "screen": "Screen 3",
            "show_time": base_time + dt.timedelta(hours=18),
            "price": 340,
            "seats_total": 150,
        },
        # DELHI (National Capital)
        {
            "movie_title": "Dunki",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/dunki-et00362806-1735203699.jpg",
            "genre": "Drama/Comedy",
            "language": "Hindi",
            "duration": 154,
            "theater_name": "PVR Cyber City Delhi",
            "theater_address": "Cyber City, Gurgaon, Delhi NCR",
            "state": "Delhi",
            "city": "Delhi",
            "screen": "Screen 2",
            "show_time": base_time + dt.timedelta(hours=15),
            "price": 300,
            "seats_total": 160,
        },
        {
            "movie_title": "Jawan",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/jawan-et00331372-1724698944.jpg",
            "genre": "Action/Thriller",
            "language": "Hindi",
            "duration": 163,
            "theater_name": "INOX Raghuram Cinemas",
            "theater_address": "DLF Place, SID, Delhi",
            "state": "Delhi",
            "city": "Delhi",
            "screen": "Screen 1",
            "show_time": base_time + dt.timedelta(hours=17),
            "price": 310,
            "seats_total": 175,
        },
        # PUNE (Maharashtra)
        {
            "movie_title": "Vedaa",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/vedaa-et00357149-1735725530.jpg",
            "genre": "Action/Drama",
            "language": "Hindi",
            "duration": 138,
            "theater_name": "PVR Cinemas Pune",
            "theater_address": "ESquare Mall, Viman Nagar, Pune",
            "state": "Maharashtra",
            "city": "Pune",
            "screen": "Screen 4",
            "show_time": base_time + dt.timedelta(hours=14),
            "price": 260,
            "seats_total": 130,
        },
        # KOLKATA (West Bengal)
        {
            "movie_title": "Bengali Cinema",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/gotonjoli-et00479559-1780200000.jpg",
            "genre": "Drama",
            "language": "Bengali",
            "duration": 155,
            "theater_name": "PVR Cinemas Kolkata",
            "theater_address": "South City Mall, Kolkata",
            "state": "West Bengal",
            "city": "Kolkata",
            "screen": "Screen 2",
            "show_time": base_time + dt.timedelta(hours=16),
            "price": 240,
            "seats_total": 120,
        },
        # DELHI DAY 2 SHOWS
        {
            "movie_title": "Pushpa 2: The Rise",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/pushpa-part-2-the-rule-et00356724-1734598734.jpg",
            "genre": "Action/Drama",
            "language": "Hindi",
            "duration": 200,
            "theater_name": "PVR Select City Walk",
            "theater_address": "Select City Walk, Saket, Delhi",
            "state": "Delhi",
            "city": "Delhi",
            "screen": "Screen 5",
            "show_time": base_time + dt.timedelta(days=1, hours=15),
            "price": 320,
            "seats_total": 160,
        },
        # BANGALORE DAY 2 SHOWS
        {
            "movie_title": "Article 370",
            "movie_poster": "https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/article-370-et00356631-1737969068.jpg",
            "genre": "Political Drama",
            "language": "Hindi",
            "duration": 160,
            "theater_name": "Cinepolis Bangalore",
            "theater_address": "UB City Mall, Bangalore",
            "state": "Karnataka",
            "city": "Bengaluru",
            "screen": "Screen 6",
            "show_time": base_time + dt.timedelta(days=1, hours=16),
            "price": 290,
            "seats_total": 140,
        },
    ]

    inserted = await db.movie_shows.insert_many(shows)

    seat_docs = []
    premium_rows = {"A", "B"}
    regular_rows = {"C", "D", "E", "F"}
    
    # Create seats for each show with realistic theater layout
    for idx, show_id in enumerate(inserted.inserted_ids):
        show = shows[idx]
        show_update = {"_id": show_id}
        
        # Generate seats based on show capacity
        all_rows = ["A", "B", "C", "D", "E", "F", "G", "H"]
        seats_per_row = 15
        
        for row in all_rows[:6]:  # 6-8 rows depending on theater
            for seat in range(1, seats_per_row + 1):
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
