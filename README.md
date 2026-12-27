# BUS360 — Travel Booking Platform for India (Buses · Govt RTC · Flights · Trains · Hotels · Metro)

**Your Journey, Your Seat, Your Experience.**

A complete bus booking platform inspired by RedBus, built as a full-stack
project: a premium warm travel-inspired frontend (off-white `#F8F6F2`,
deep orange `#E85D26` / `#C94B1C`, charcoal `#252525` — no blue/purple
theme colours) with an interactive 3D bus interior for seat selection,
plus a Node.js + Express REST API with a SQLite database.

- **Live frontend:** https://shashibanoth868-dot.github.io/bus-booking/frontend/
- **Repository:** https://github.com/shashibanoth868-dot/bus-booking
- Built by **Banoth Shashikanth** — CSE 2nd year, IIT BHU.

> **Honest scope:** BUS360 runs on realistic **demo data** (operators, routes,
> times, prices, seat availability) and a **demo payment flow**. It is not
> connected to live operator inventory and no real money moves. No card
> details are ever collected or stored.

## Features

### Frontend (`frontend/` — works standalone, no build step)
- **Homepage** — hero search (From / To / Journey Date / Return Date /
  Passengers), swap cities, city autocomplete, recent searches, popular
  destinations, popular routes, offers, featured operators.
- **Current location** — “Use my current location” in bus search (and
  near-me buttons in Flights / Trains / Hotels / Metro): browser
  geolocation with permission-denied fallback (manual search always works),
  nearest supported city from city coordinates, detected area + accuracy,
  nearby boarding points and near-me routes, last location remembered in
  localStorage with a refresh button. Works on the HTTPS GitHub Pages site;
  on iPhone enable Precise Location for exact area.
- **BUS360 app (installable PWA)** — orange logo, splash screen, mobile
  bottom navigation (Home/Search/Hotels/Bookings/More), **Install App**
  button (Android/Chrome install prompt; iPhone Safari Share → Add to
  Home Screen instructions), manifest shortcuts (Search Buses, My
  Bookings, Hotels Near Me), offline app-shell service worker. This is a
  PWA — not a Play Store / App Store listing (those need developer
  accounts/fees). Install: Android Chrome → Install App button or ⋮ →
  Install app; iPhone Safari → Share → Add to Home Screen.
- **India-wide data** — 3,300+ places (cities, district/mandal towns & villages) across 36 states/UTs, 49 operators (12 private + **37 state government RTCs**),
  **buses on every place-pair route** (e.g. Hyderabad → Utnoor) — 250 curated demo buses on
  63 popular routes plus deterministic generated demo buses (6–8 per route,
  seeded by city pair, distance estimated from city coordinates) for every
  other pair, so no search comes back empty (AC Sleeper, Non-AC Sleeper, Volvo AC
  Semi-Sleeper, AC Seater, Non-AC Seater).
- **Filters & sorting** — AC/Non-AC, sleeper/seater, departure time band,
  max price, minimum rating, operator; sort by departure, price, duration,
  rating.
- **Interactive 3D bus interior** — drag to rotate (mouse + touch), clickable
  berths/seats with lower/upper decks for sleepers, available / selected /
  booked / ladies seat states, per-seat fare; clean 2D seat-map toggle.
- **Booking flow** — boarding & dropping point selection with times,
  per-passenger details with validation (name, age, gender, Indian mobile),
  fare breakdown, offer codes.
- **Demo payment** — UPI / Card (disabled in demo, no card data) /
  Net Banking / Wallet method selection with a mock processing flow.
- **Confirmation** — PNR-style booking ID (`BUS360XXXXXX`), ticket view,
  print/download ticket.
- **My Bookings** — history in `localStorage`, view ticket, cancel booking
  (seats are released).
- **Login / Register** — demo account in the browser; syncs to the backend
  when it is running.
- **Admin dashboard (demo)** — revenue/bookings/seats stats, revenue chart,
  all bookings, add/edit/delete custom buses.
- **Govt Buses** — all 37 state/UT RTCs (APSRTC, TSRTC, KSRTC Karnataka &
  Kerala, MSRTC, GSRTC, RSRTC, UPSRTC, TNSTC/SETC, WBTC, OSRTC, ASTC, …)
  with service types (Garuda, Rajdhani, Airavat, Shivneri, …), searchable,
  bookable end-to-end; Government/Private filter in bus results.
- **Flights** — 50 airports, 6 airlines (IndiGo, Air India, SpiceJet, Akasa,
  Air India Express, Alliance Air), deterministic flights for any airport
  pair, stops/airline filters, sorting, 180-seat selection map, passenger
  validation, demo payment, PNR ticket.
- **Trains** — 60 stations, deterministic trains for any station pair,
  classes SL/3A/2A/1A/CC/EC with fares + CNF/RAC/WL demo availability,
  passenger details, demo payment, PNR ticket (not IRCTC).
- **Hotels** — 41 cities, 10 demo hotels per city, price/rating filters,
  sorting (incl. **nearest first** when location is known), room types
  (Deluxe/Premium/Suite), guest details, demo payment, confirmation voucher.
  **Hotels near you:** after fetching current location, the homepage shows
  the nearest hotels (distance from you, price/night, rating, amenities)
  with direct Book / View details and “View all hotels near me”.
  **Hotel detail:** photo gallery (generated demo photos, tap thumbnails),
  description, amenities, policies, check-in/out times, demo property
  phone (`tel:` link, labelled demo), address + **View on Google Maps**
  and **Directions from my location** links.
- **Metro** — 19 operating Indian metro systems (Hyderabad, Delhi, Namma
  Bengaluru, Chennai, Mumbai, Kolkata, Pune, Ahmedabad, Kochi, Lucknow,
  Jaipur, Nagpur, Indore, Patna, Gurugram, Noida, Kanpur, Agra, Bhopal),
  733 stations, real lines/interchanges, route + fare by stops, single/
  return/day-pass/smart-card-recharge, QR-style ticket clearly marked
  **DEMO — NOT VALID FOR TRAVEL**.
- **Unified My Bookings** — bus/flight/train/hotel/metro with type badges,
  ticket/voucher view and cancel.
- **Help & Support** — FAQ, support details and the "Make it real" key guide.
- Fully responsive (Android / iPhone / tablet / laptop: 100dvh, safe-area
  insets, 44px tap targets, 16px inputs to stop iOS zoom), Inter/Poppins typography,
  white cards with beige borders and soft shadows, animated India route-map hero
  (glowing city pins, flowing route arcs, bus/flight/train/metro chips),
  charcoal footer. Seat colours: available soft green, selected deep orange,
  booked muted red, premium/ladies golden, disabled light grey.

### Backend (`backend/` — Node.js + Express)
- **Database:** Node's built-in `node:sqlite` with automatic JSON-file
  fallback. Tables: users, cities, operators, buses, bookings, payments,
  offers. Seeded deterministically: 3,300+ places, 15 operators, 320 curated
  buses; searching any other supported pair generates its buses once and
  persists them to SQLite (stable ids), so seat map/booking work by id.
- **Auth:** register/login with scrypt password hashing + Bearer tokens.
- **Bookings:** create (double-booking protection per bus+date+seat),
  list, view, cancel; PNR-style IDs; server-computed fares.
- **Payments:** `POST /api/payments/demo` mock flow that rejects card
  numbers/CVV; `src/payments/gateway.js` is structured for a Razorpay-style
  gateway via `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` env keys.
- **Admin API:** stats, bookings, add/update/delete buses, guarded by a
  demo `x-admin-token` header (env `ADMIN_TOKEN`).
- CORS enabled so the GitHub Pages frontend can call a locally running API.

#### API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/cities?q=` | City search/autocomplete |
| GET | `/api/operators`, `/api/offers` | Operators, offers |
| GET | `/api/buses?from=&to=&date=&ac=&type=&operator=&maxPrice=&minRating=&sort=` | Search + filter + sort |
| GET | `/api/buses/:id?date=` | Bus detail, boarding/dropping, seat map |
| POST | `/api/auth/register`, `/api/auth/login` | Auth |
| GET | `/api/auth/me` | Current user |
| POST/GET | `/api/bookings` | Create / list bookings |
| GET | `/api/bookings/:id` | Booking detail |
| POST | `/api/bookings/:id/cancel` | Cancel booking |
| GET | `/api/location/nearest?lat=&lng=` | Nearest city + nearest hotel city |
| GET | `/api/hotels/near?lat=&lng=&limit=` | Nearest hotels, distance-sorted |
| GET | `/api/hotels?city=&sort=distance&lat=&lng=` | Hotels in a city |
| GET | `/api/hotels/:id?lat=&lng=` | Hotel detail (demo phone, photos, Maps URL) |
| GET | `/api/providers` | Provider key status (demo/live per module) |
| POST | `/api/payments/demo` | Demo payment |
| GET | `/api/admin/stats`, `/api/admin/bookings` | Admin data |
| POST/PUT/DELETE | `/api/admin/buses[/:id]` | Manage buses |

## Run it

### Frontend only (easiest)
Open `frontend/index.html` in Chrome, or visit the live site above.
Bookings are saved in your browser.

### Full stack (frontend + backend)
```bash
cd backend
npm install
npm start          # API on http://localhost:3000
```
Then open `frontend/index.html` (or serve the folder). The frontend detects
the local API automatically and syncs bookings/payments/auth to it;
without the backend it runs fully on `localStorage`.

### Tests
```bash
cd backend && npm test    # 88 API smoke tests
```
The frontend booking flow (search → filter → 3D seat select → boarding →
passengers → offer → demo payment → ticket → cancel → auth → admin) is
covered by an automated DOM test during development (36 checks).

## Project structure
```text
bus-booking/
  frontend/
    index.html   # BUS360 single-page app (all views)
    style.css    # warm off-white/orange/charcoal theme, 3D seat styles
    data.js      # cities, operators, demo bus generator, seat maps, offers
    script.js    # search, filters, 3D/2D seats, booking, payment, admin
  backend/
    src/
      server.js / app.js
      routes/    # catalog, buses, bookings, auth, payments, admin
      data/      # seed.js (demo data), db.js (SQLite + JSON fallback)
      payments/  # gateway.js (Razorpay-ready, demo by default)
      middleware/auth.js
    tests/smoke.test.js
```

## Limitations / next steps
- Demo inventory only — connect a real operator/GDS API for live seats.
- Demo payments only — wire Razorpay live keys + webhooks for real payments.
- Backend is not deployed publicly (GitHub Pages serves the frontend only).
  Deploy options when ready: Render/Railway/Fly.io/a VPS — set env keys
  (see `backend/.env.example`), `CORS_ORIGIN=https://shashibanoth868-dot.github.io`,
  then point the frontend API base at the deployed URL. (Render signup
  previously asked for card verification; nothing was entered.)
- Admin auth is a demo token; add real admin accounts before production.
