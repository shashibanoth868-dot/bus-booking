# Bus Booking

A bus ticket booking project with a **separate backend and frontend** structure.

## Project Structure

```text
bus-booking/
  backend/    # Node.js + Express REST API (ready)
    src/
      server.js          # entry point
      app.js             # Express app + routes wiring
      routes/            # auth, buses, bookings
      middleware/auth.js # password hashing + token auth
      data/store.js      # JSON storage + seed buses
    tests/smoke.test.js  # end-to-end smoke test
    package.json
    .env.example
  frontend/   # Frontend UI (planned, see frontend/README.md)
  README.md
```

## Backend

REST API built with **Node.js + Express**:

- Search buses by source, destination and date
- Seat availability per bus and date
- User register / login (passwords hashed with Node `crypto` scrypt, Bearer token auth)
- Create, list, view and cancel bookings
- Double-booking protection for the same seat, bus and date
- Input validation and consistent JSON error responses
- JSON file storage (no database setup needed to run locally)

### How to Run Backend

```bash
cd backend
npm install
npm start
# API runs on http://localhost:3000
```

For auto-restart while developing: `npm run dev`
Run the smoke test: `npm test`

Copy `backend/.env.example` to `backend/.env` if you want to change the port.

### API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | No | Health check |
| GET | `/api/buses?from=Hyderabad&to=Varanasi&date=2027-01-05` | No | Search buses |
| GET | `/api/buses/:id` | No | Bus details |
| GET | `/api/buses/:id/seats?date=2027-01-05` | No | Seat map for a date |
| POST | `/api/auth/register` | No | Register `{name, email, password}` |
| POST | `/api/auth/login` | No | Login `{email, password}` |
| GET | `/api/auth/me` | Bearer | Current user |
| POST | `/api/bookings` | Bearer | Book `{busId, date, seatNumbers}` |
| GET | `/api/bookings` | Bearer | My bookings |
| GET | `/api/bookings/:id` | Bearer | Booking details |
| DELETE | `/api/bookings/:id` | Bearer | Cancel booking |

### Example

```bash
curl "http://localhost:3000/api/buses?from=Hyderabad&to=Varanasi"

curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Shashi","email":"shashi@example.com","password":"secret123"}'

curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"busId":"bus-1","date":"2027-01-05","seatNumbers":[1,2]}'
```

## Frontend

Planned UI in [`frontend/`](frontend/README.md) — search, seat selection, login and my-bookings pages connecting to the backend API.

## Future Improvements

- Build the frontend UI
- Move storage to MongoDB/PostgreSQL
- JWT auth with expiry and refresh tokens
- Payment integration and email ticket confirmation
- Admin APIs to add/update buses

## Author

Banoth Shashikanth — CSE 2nd year, IIT BHU
