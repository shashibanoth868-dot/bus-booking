# BUS360 Frontend

**Your Journey, Your Seat, Your Experience.**

Premium warm travel-inspired bus booking UI — off-white background, deep
orange brand colour, charcoal text, white cards (no blue/purple theme) —
with an interactive 3D bus interior. **No server or installation needed** — open `index.html` in Chrome.

Live site: https://shashibanoth868-dot.github.io/bus-booking/frontend/

## Features
- Hero search with place autocomplete (3,300+ places, district/state shown), swap, dates, passengers,
  recent searches, popular destinations/routes, offers, featured operators
- Buses on **every place-pair route** (3,300+ places incl. small towns/villages like Utnoor): 250 curated demo buses on 63
  popular routes + deterministic generated demo buses for every other pair
  (same ids/times/prices on every load); filters (AC, sleeper/seater, time, price,
  rating, operator) and sorting
- 3D rotatable seat selection (lower/upper berths, ladies seats) + 2D map
- Boarding/dropping points, passenger validation, offer codes
- Demo payment (UPI/netbanking/wallet; card disabled, no card data collected)
- PNR-style booking ID, printable ticket, My Bookings with cancel
- **Govt Buses**: 37 state/UT RTCs with services, bookable via bus search
  (Government filter)
- **Flights**: 50 airports, filters/sort, seat map, PNR ticket
- **Trains**: 60 stations, SL/3A/2A/1A/CC/EC fares + CNF/RAC/WL demo status
- **Hotels**: 41 cities, filters/sort (incl. nearest first), room types,
  voucher; **Hotels near you** after fetching current location (direct
  booking), hotel detail with photo gallery, demo property phone,
  View on Google Maps + directions
- **Installable app (PWA)**: Install App button, splash, mobile bottom
  nav, offline shell. Android: Chrome → Install App. iPhone: Safari →
  Share → Add to Home Screen. Not on Play Store/App Store.
- **Metro**: 19 systems / 733 stations, route+fare, DEMO ticket
  (NOT VALID FOR TRAVEL)
- Unified My Bookings across all modules with type badges + cancel
- Login/Register (demo), Admin dashboard (demo), Help & FAQ + key guide
- Animated route-map hero (no bus photo); responsive Android/iPhone/tablet/laptop
  (100dvh, safe-area, 44px tap targets, 16px inputs); bookings saved in `localStorage`

Demo data only — not live operator inventory, no real payments.
Backend API is in `../backend/`, deployed at
https://bus360-backend-gold.vercel.app — the frontend syncs
bookings/payments/auth to it automatically, with standalone demo fallback.

Built by Banoth Shashikanth — CSE 2nd year, IIT BHU.
