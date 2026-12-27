# BUS360 — Bus Booking Backend

REST API for the BUS360 bus ticket booking app, built with **Node.js + Express**.

> **Demo data:** cities, operators, buses, prices, ratings, offers and payments
> are seeded sample data for development/portfolio demos — not live inventory.
> Demo payments never charge real money, and card details are never accepted
> or stored by this API.

## All-route coverage

3,300+ places (cities, district/mandal towns & villages). `GET /api/buses?from=X&to=Y` returns buses for **every**
supported pair: curated routes from the seed, and for any other pair,
deterministic generated demo buses (seeded by city pair, distance from
city coordinates) that are persisted to SQLite on first search with
stable ids — seat map, booking and cancel work exactly like curated
buses. Demo inventory only, not live availability.

## Highlights

- **Database:** Node's built-in `node:sqlite` (Node ≥ 22.5; no native install),
  with an automatic JSON-file fallback (same interface) if SQLite is
  unavailable or `DB_PATH` ends in `.json`. Tables: `users`, `cities`,
  `operators`, `buses`, `bookings` (typed: bus/flight/train/hotel/metro),
  `payments`, `offers`, `flights`, `trains`, `hotels`, `metros` (generated
  travel inventory persisted on first search).
- **Seed data** (deterministic, `src/data/seed.js`, inserted on first run):
  88 Indian cities across states/UTs (with aliases like Bangalore → Bengaluru),
  15 operators (Orange, VRL, KPN, SRS, APSRTC, TSRTC, IntrCity, Zingbus, …),
  64 routes (Hyderabad–Bengaluru/Chennai/Vijayawada/Mumbai, Delhi–Jaipur,
  Mumbai–Pune, Bengaluru–Chennai, Chennai–Coimbatore, Delhi–Lucknow,
  Kolkata–Bhubaneswar, …) generating **320 curated buses** across AC/Non-AC Sleeper,
  AC/Non-AC Seater and Volvo AC Semi-Sleeper, with timings, prices, ratings,
  amenities, boarding/dropping points and seat layouts.
- **Auth:** register/login with scrypt-hashed passwords + Bearer tokens.
  Bookings also work as guest with a phone number.
- **Bookings:** PNR-style IDs (`BUS360XXXXXX`), server-computed totals,
  double-booking protection per bus + date + seat, cancellation.
- **Travel modules:** `GET /api/govt-operators` (37 RTCs), `/api/airports`,
  `/api/flights?from=HYD&to=DEL` + `/api/flights/:id/seats`, `/api/stations`,
  `/api/trains?from=SC&to=NDLS&class=3A`, `/api/hotels?city=Hyderabad`,
  `/api/location/nearest?lat=&lng=`, `/api/hotels/near?lat=&lng=&limit=`
  (nearest hotels sorted by `distanceKm`, with demo property phone, photo
  list, Google Maps + directions URLs), `/api/hotels/:id?lat=&lng=`
  (full hotel detail),
  `/api/metro/systems`, `/api/metro/route?city=&from=&to=`,
  `GET /api/buses?...&govt=true`, typed bookings via `POST /api/bookings`
  (`type: flight|train|hotel|metro|bus`), `GET /api/providers`.
- **Payments:** demo gateway + **Razorpay test-mode ready**
  (`POST /api/payments/razorpay/order`, `/verify` with HMAC signature
  check). Free `rzp_test_` keys enable real test checkout; without keys a
  clearly-labelled demo order is returned. No card data accepted/stored.
- **Admin:** stats, all bookings, bus CRUD — guarded by a demo
  `x-admin-token` header (env `ADMIN_TOKEN`, default `bus360-admin-demo`;
  change it before any deployment).
- **CORS** enabled for the GitHub Pages frontend (`CORS_ORIGIN`, default `*`).

## Project Structure

```text
backend/
  src/
    server.js            # entry point
    app.js               # Express app, CORS, route wiring
    routes/
      catalog.js         # cities / operators / offers
      buses.js           # search + filters + sort, details, seat map
      auth.js            # register / login / me
      bookings.js        # create, list, view, cancel (auth or guest)
      payments.js        # demo payment endpoint
      admin.js           # stats, bookings, bus CRUD (demo token)
    middleware/auth.js   # scrypt hashing, Bearer tokens, admin guard
    payments/gateway.js  # mock gateway, Razorpay-ready structure
    data/
      seed.js            # deterministic demo seed data
      db.js              # node:sqlite + JSON fallback data layer
      store.js           # legacy compatibility shim
    utils.js             # date/city/seat-map helpers
  tests/smoke.test.js    # integration tests (temp DB, 52 checks)
  package.json
  .env.example
```

## How to Run

```bash
npm install
npm start          # http://localhost:3000  (try /api/health)
npm run dev        # auto-restart while developing
npm test           # integration tests against a throwaway temp database
```

Copy `.env.example` to `.env` / set env vars on your host to change `PORT`,
`DB_PATH`, `CORS_ORIGIN`, `ADMIN_TOKEN`, or Razorpay keys.

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` (also legacy `/health`) | No | Health + DB kind + counts |
| GET | `/api/cities?q=hyd` | No | Search cities (name/state/code/alias) |
| GET | `/api/operators` | No | List operators |
| GET | `/api/offers` | No | Active demo offers |
| GET | `/api/buses?from=&to=&date=&ac=&type=&operator=&maxPrice=&minRating=&sort=price\|departure\|duration\|rating` | No | Search buses (from/to accept name, code or alias) |
| GET | `/api/buses/:id?date=YYYY-MM-DD` | No | Bus details, boarding/dropping points, seat map with booked seats |
| GET | `/api/buses/:id/seats?date=` | No | Seat map (legacy endpoint) |
| POST | `/api/auth/register` | No | `{name, email, password, phone?}` → `{user, token}` |
| POST | `/api/auth/login` | No | `{email, password}` → `{user, token}` |
| GET | `/api/auth/me` | Bearer | Current user |
| POST | `/api/bookings` | Bearer or guest `phone` | `{busId, date, seatNumbers, boardingPoint?, droppingPoint?, passengers?, phone?}` → booking with PNR id |
| GET | `/api/bookings` | Bearer, or `?phone=` | My bookings / guest lookup by phone |
| GET | `/api/bookings/:id` | Owner token, `?phone=`, or guest PNR | Booking details |
| POST | `/api/bookings/:id/cancel` | Owner/guest | Cancel booking |
| DELETE | `/api/bookings/:id` | Owner/guest | Cancel (legacy endpoint) |
| POST | `/api/payments/demo` | Optional | `{amount, method: upi\|card\|netbanking\|wallet, bookingId?}` — mock only, card data rejected |
| GET | `/api/admin/stats` | `x-admin-token` | Counts, revenue, DB kind |
| GET | `/api/admin/bookings?status=` | `x-admin-token` | All bookings |
| POST | `/api/admin/buses` | `x-admin-token` | Add a bus |
| PUT | `/api/admin/buses/:id` | `x-admin-token` | Update a bus |
| DELETE | `/api/admin/buses/:id` | `x-admin-token` | Delete a bus |

Errors are JSON: `{ "error": "..." }` with 400 validation, 401 auth,
404 not-found and 409 conflict (duplicate email, seat already booked,
already paid).

## Examples

```bash
curl "http://localhost:3000/api/buses?from=Hyderabad&to=Bangalore&date=2027-01-05&ac=true&sort=price"
curl "http://localhost:3000/api/cities?q=hyd"

curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Shashi","email":"shashi@example.com","password":"secret123"}'

curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" -H "Authorization: Bearer <token>" \
  -d '{"busId":"bus-1","date":"2027-01-05","seatNumbers":[1,2]}'

curl http://localhost:3000/api/admin/stats -H "x-admin-token: bus360-admin-demo"
```

## Author

Banoth Shashikanth — CSE 2nd year, IIT BHU

## Make it real — what is real now vs key-dependent

**Real and working right now (no keys needed):** complete app logic —
all-place bus search (incl. Hyderabad → Utnoor), every state government RTC (37),
flights (50 airports), trains (60 stations), hotels (41 cities), metro
(19 systems, 733 stations with real lines/stations/interchanges),
distance-based fares and timings, seat maps, full booking flows with
validation (name/age/gender/Indian mobile/email), unified My Bookings +
cancel, auth (scrypt + tokens), admin, SQLite persistence, REST APIs,
and Razorpay **test-mode** order creation + signature verification code.

**Needs provider accounts/keys (live inventory & real tickets):**
Real bookings cannot be sold without contracts with the providers —
no app can legally issue a real bus/flight/train/hotel/metro ticket
without them. BUS360 is built real-ready: add keys to `backend/.env`
(see `backend/.env.example`), check `GET /api/providers`, and each
module switches from labelled demo data to its live adapter.

| Module | Where to get access (plain language) | Env keys |
|---|---|---|
| Payments | **Razorpay** — sign up free at razorpay.com, test keys are instant (Dashboard → Settings → API Keys). Live payments need KYC (PAN, bank account; business/GST for higher limits). | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| Buses | Bus aggregator/partner API — e.g. AbhiBus or redBus partner programmes, Bitla, IntrCity B2B. Usually needs a business, agreement and sometimes a refundable deposit/wallet balance. | `BUS_API_KEY` |
| Flights | Amadeus self-service developer account is free to start (test data, then production approval); TBO/TripJack B2B need business KYC + deposit. | `FLIGHT_API_KEY`, `FLIGHT_API_SECRET` |
| Trains | Only IRCTC-authorised partners can sell train tickets. Apply via IRCTC's partner/agent programme — business + security deposit; no public self-serve API key exists. | `TRAIN_API_KEY` |
| Hotels | Hotel aggregators — TBO, RateHawk, Hotelbeds, Agoda partner. Business KYC, sometimes deposit. | `HOTEL_API_KEY`, `HOTEL_API_SECRET` |
| Metro | Each city metro corporation / ONDC mobility partner programme. City-by-city agreements; no single all-India key. | `METRO_API_KEY` |

Until keys are added, every screen and ticket is clearly labelled
**demo** (metro tickets say **DEMO — NOT VALID FOR TRAVEL**), demo
payments move no money, and card details are never collected.
