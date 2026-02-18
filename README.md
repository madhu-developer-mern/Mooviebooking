# Super Booking Microservices App

Full-stack booking platform with:
- React frontend
- FastAPI backend (microservice-style routers)
- MongoDB Atlas storage (using your provided URI)
- JWT auth (register/login)
- Railway, Bus, and Movie booking
- Payment and Profile services
- Movie seat realtime updates over WebSocket

## Folder Structure

```text
backend/
  main.py
  .env
  requirements.txt
  common/
    config.py
    database.py
    auth.py
    security.py
    serializers.py
  services/
    auth_service/
    home_service/
    booking_service/
      (railway, bus, movie + websocket + seed)
    payment_service/
    profile_service/
  scripts/
    download_ssl_cert.ps1
  certs/

frontend/
  package.json
  vite.config.js
  src/
    App.jsx
    api.js
    styles.css
```

## Backend Setup

1. Install dependencies:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Download MongoDB TLS CA certificate:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\download_ssl_cert.ps1
```

3. Start FastAPI server:

```powershell
uvicorn main:app --reload --port 8000
```

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and calls backend at `http://localhost:8000`.

## Key API Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `GET /home/menu`
- `GET /home/dashboard`
- `POST /bookings/railway`, `GET /bookings/railway`
- `POST /bookings/bus`, `GET /bookings/bus`
- `GET /bookings/movie/shows`
- `GET /bookings/movie/shows/{show_id}/seats`
- `POST /bookings/movie`
- `GET /bookings/movie`
- `POST /payments`, `GET /payments`
- `GET /profile`, `PUT /profile`
- `WS /bookings/ws/movie/{show_id}`

## Notes

- MongoDB URI is loaded from `backend/.env` and prefilled with your provided Atlas URI.
- On startup, movie show data and seats are seeded if empty.
- JWT is required for all services except health and auth endpoints.
