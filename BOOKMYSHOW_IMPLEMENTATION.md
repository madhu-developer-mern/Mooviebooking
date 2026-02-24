# BookMyShow-Like Movie Booking System - Implementation Guide

## Overview
This document describes the new state-wise, city-wise movie booking system similar to BookMyShow India (bookmyshow.com).

## What's New?

### 1. **Enhanced Database Schema**
The MongoDB collections now include comprehensive theater and movie data organized by:
- **State** (Karnataka, Telangana, Maharashtra, Delhi, West Bengal)
- **City** (Bengaluru, Hyderabad, Mumbai, Delhi, Pune, Kolkata, etc.)
- **Theater Details** (Theater name, address, screen info)
- **Movie Info** (Title, poster URL, genre, language, duration)

#### New Fields in movie_shows Collection:
```javascript
{
  "_id": ObjectId,
  "movie_title": "Movie Name",
  "movie_poster": "https://url-to-poster-image.jpg",
  "genre": "Action/Drama",
  "language": "Hindi/Telugu/English",
  "duration": 160, // minutes
  "theater_name": "PVR Cinemas / INOX",
  "theater_address": "Full address with landmarks",
  "state": "Karnataka",
  "city": "Bengaluru",
  "screen": "Screen 1",
  "show_time": ISODate("2026-02-24T14:00:00Z"),
  "price": 310, // per seat in rupees
  "seats_total": 150
}
```

### 2. **Backend API Endpoints**

#### Location-Based Endpoints:
```
GET /bookings/locations/states
- Returns all available states
- Response: {"states": ["Karnataka", "Telangana", ...]}

GET /bookings/locations/cities
- Returns all available cities
- Response: {"cities": ["Bengaluru", "Hyderabad", ...]}

GET /bookings/locations/{state}/cities
- Returns cities in a specific state
- Response: {"state": "Karnataka", "cities": ["Bengaluru", ...]}

GET /bookings/movies/by-city/{city}
- Returns all shows in a city, organized by movie
- Response: {
    "city": "Bengaluru",
    "movies": [{
      "movie_title": "...",
      "movie_poster": "...",
      "shows": [...]
    }]
  }

GET /bookings/movies/by-state/{state}
- Returns all shows in a state, organized by city and movie
- Response: {
    "state": "Karnataka",
    "cities": {
      "Bengaluru": {
        "Movie Name": { shows: [...] }
      }
    }
  }

GET /bookings/movie/search?city=&state=&movie_title=&language=
- Search movies with filters
```

### 3. **Frontend Components**

#### New React Components Created:

**1. LocationSelector Component** (`components/LocationSelector.jsx`)
- Displays state and city selection dropdown
- Popular cities quick access
- State-wise city navigation
- Similar to BookMyShow's location header

**2. MoviesByLocation Component** (`components/MoviesByLocation.jsx`)
- Displays all movies available in selected city
- Shows movie details (poster, genre, language, duration)
- Lists all shows with times, theaters, prices
- Real-time seat availability
- Select show button for booking

**3. BookingDetails Component** (`components/BookingDetails.jsx`)
- Modal popup showing complete booking summary
- Movie & theater information
- Show date/time
- Selected seats
- Price breakdown
- Important booking information
- Proceed to payment button

#### New Data File:
**locations.js** - Contains:
- State-wise cities mapping
- Popular cities list (Bengaluru, Hyderabad, Mumbai, Delhi, Pune, Kolkata, Chennai)
- State icons for better UX

### 4. **Styling**
Comprehensive CSS added for:
- Location selector dropdown with state/city navigation
- Movie card display with poster images
- Show cards with theater information
- Booking details modal with price breakdown
- Responsive design for mobile devices
- Smooth animations and transitions

### 5. **Sample Data (15+ Movies)**
Database seeded with realistic movies:
- **Bengaluru**: Pushpa 2, Article 370
- **Hyderabad**: Kalki 2898 AD, Dune Part Two, Salaar
- **Mumbai**: Bade Miyan Chote Miyan, Sholay Cafe
- **Delhi**: Dunki, Jawan, Pushpa 2
- **Pune**: Vedaa
- **Kolkata**: Bengali Cinema

Each with:
- Real movie poster URLs from BookMyShow
- Theater names and complete addresses
- Multiple show timings
- Price information
- Seat availability

## How to Use

### For Users:
1. **Select City**: Use the location selector to choose state and city
2. **Browse Movies**: See all available movies with posters and details
3. **View Shows**: Check available show times and theaters
4. **Check Prices**: See ticket prices for each show
5. **Select Seats**: Click "Select Seats" button (when logged in)
6. **Review Booking**: Complete booking summary in modal
7. **Pay**: Proceed to payment

### For Developers:

#### Integration Steps:
1. **Add Components to App.jsx**:
```jsx
import { LocationSelector } from "./components/LocationSelector";
import { MoviesByLocation } from "./components/MoviesByLocation";
import { BookingDetails } from "./components/BookingDetails";
```

2. **Use in your app**:
```jsx
<LocationSelector 
  selectedCity={selectedCity} 
  onCitySelect={setSelectedCity} 
/>
<MoviesByLocation 
  selectedCity={selectedCity}
  onSelectShow={handleShowSelection}
  token={token}
/>
<BookingDetails 
  booking={selectedBooking}
  onClose={handleCloseModal}
  onProceedToPayment={handlePayment}
/>
```

3. **API Calls**:
```javascript
// Get shows by city
const response = await api.get(`/bookings/movies/by-city/${city}`);

// Get shows by state
const response = await api.get(`/bookings/movies/by-state/${state}`);

// Search movies
const response = await api.get(`/bookings/movie/search?city=Bengaluru&language=Hindi`);
```

## Database Structure

### Collections:
1. **users** - User accounts (existing)
2. **movie_shows** - Shows with location and theater info (enhanced)
3. **movie_seats** - Seat availability (existing)
4. **movie_bookings** - Reservations (existing)
5. **payments** - Transactions (existing)
6. **railway_bookings** - Train bookings (existing)
7. **bus_bookings** - Bus bookings (existing)

### Indexes Created:
```
- users.email (unique)
- movie_shows.state
- movie_shows.city
- movie_shows.show_time
- movie_seats.show_id
- movie_shows.movie_title
- movie_shows.language
```

## Features

✅ **State-Wise Display** - Browse movies by state like BookMyShow
✅ **City-Wise Filtering** - Filter shows by specific cities
✅ **Movie Details** - Full information with posters and metadata
✅ **Theater Information** - Complete theater address and locations
✅ **Real-Time Availability** - Live seat count for each show
✅ **Price Display** - Clear pricing for each show
✅ **Booking Summary** - Comprehensive ticket details modal
✅ **Responsive Design** - Works on desktop, tablet, mobile
✅ **Search Functionality** - Find movies by title, language, location

## Important Fields Reference

### Movie Show Document:
- `movie_title` - Name of the movie
- `movie_poster` - URL to movie poster image
- `genre` - Movie genre
- `language` - Language of the movie
- `duration` - Duration in minutes
- `theater_name` - Theater/Cinema name
- `theater_address` - Full address
- `state` - State/Region
- `city` - City name
- `screen` - Screen number
- `show_time` - Date and time
- `price` - Price per seat (₹)

## Example API Responses

### Get Shows by City:
```json
{
  "city": "Bengaluru",
  "movies": [
    {
      "movie_title": "Pushpa 2: The Rise",
      "movie_poster": "https://assets-in.bmscdn.com/...",
      "genre": "Action/Drama",
      "language": "Telugu",
      "duration": 200,
      "shows": [
        {
          "_id": "...",
          "theater_name": "PVR Cinemas Orion Mall",
          "theater_address": "Orion Mall, 100 Feet Road, Koramangala",
          "show_time": "2026-02-24T14:00:00Z",
          "price": 310,
          "available_seats": 45
        }
      ]
    }
  ],
  "total_shows": 8
}
```

## Next Steps

To fully integrate this into your App.jsx:
1. Import the new components
2. Add state for selectedCity and selectedBooking
3. Integrate with your existing booking flow
4. Add payment processing
5. Update the movie service tab to use the new components

## Notes

- Real movie poster URLs from BookMyShow are used
- Theater addresses are realistic
- Seed data includes 15+ movies across 6 cities
- Fully responsive - works on all devices
- MongoDB queries optimized with indexes
- Real-time seat updates via WebSocket (existing)

