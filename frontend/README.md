# Bus Booking Frontend

Frontend UI for the Bus Booking project (planned).

It will connect to the backend REST API in [`../backend`](../backend):

- Search buses: `GET /api/buses?from=Hyderabad&to=Varanasi`
- Seat selection: `GET /api/buses/:id/seats?date=YYYY-MM-DD`
- Login / register: `POST /api/auth/login`, `POST /api/auth/register`
- Bookings: `POST /api/bookings`, `GET /api/bookings`

## Planned Pages

- Home / bus search
- Bus results + seat selection
- Login / register
- My bookings

Status: placeholder — backend API is ready, frontend UI is next.
