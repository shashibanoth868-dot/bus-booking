// Travel modules API: flights, trains, hotels, metro, govt operators.
// Deterministic demo inventory (generated + persisted to SQLite on first
// search) until provider keys are configured — see providers.js / README.
const express = require('express');
const db = require('../data/db');
const T = require('../data/travel');
const providers = require('../providers');
const { isValidDate } = require('../utils');

const router = express.Router();
const demoNote = (mod) => providers.configured(mod)
  ? 'Provider keys configured; live adapter pending verification.'
  : 'Demo inventory — connect provider API keys to go live (README: Make it real).';

function persist(table, rows) {
  rows.forEach((r) => { if (!db.getById(table, r.id)) db.insert(table, { ...r, demo: true }); });
  return rows;
}
function findAirport(v) {
  const q = String(v || '').trim().toLowerCase();
  return T.airports.find((a) => a.code.toLowerCase() === q || a.city.toLowerCase() === q) || null;
}
function findStation(v) {
  const q = String(v || '').trim().toLowerCase();
  return T.stations.find((s) => s.code.toLowerCase() === q || s.city.toLowerCase() === q ||
    s.name.toLowerCase() === q) || null;
}

router.get('/providers', (req, res) => res.json({ providers: providers.status() }));
router.get('/govt-operators', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const list = T.govtOperators.filter((g) =>
    !q || `${g.name} ${g.state}`.toLowerCase().includes(q));
  res.json({ count: list.length, demo: true, note: demoNote('bus'), operators: list });
});
router.get('/airports', (req, res) =>
  res.json({ count: T.airports.length, airports: T.airports, airlines: T.airlines }));
router.get('/stations', (req, res) =>
  res.json({ count: T.stations.length, stations: T.stations, classes: T.trainClasses }));
router.get('/hotel-cities', (req, res) =>
  res.json({ count: T.hotelCities.length, cities: T.hotelCities }));

// GET /api/flights?from=HYD&to=DEL&date=YYYY-MM-DD&class=Economy&stops=0&airline=&sort=price
router.get('/flights', (req, res) => {
  const from = findAirport(req.query.from), to = findAirport(req.query.to);
  if (!from || !to) return res.status(400).json({ error: 'from/to must be airport codes or cities (see /api/airports)' });
  if (from.code === to.code) return res.status(400).json({ error: 'from and to cannot be the same' });
  if (req.query.date && !isValidDate(req.query.date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  const mult = req.query.class === 'Business' ? 2.6
    : req.query.class === 'Premium Economy' ? 1.5 : 1;
  let flights = persist('flights', T.flightsForRoute(from.code, to.code))
    .map((f) => ({ ...f, price: Math.round(f.price * mult), travelClass: req.query.class || 'Economy' }));
  if (req.query.stops !== undefined) flights = flights.filter((f) => f.stops === Number(req.query.stops));
  if (req.query.airline) flights = flights.filter((f) =>
    f.airline.toLowerCase().includes(String(req.query.airline).toLowerCase()));
  const sort = req.query.sort || 'price';
  flights.sort((a, b) => sort === 'departure' ? a.departureMins - b.departureMins
    : sort === 'duration' ? a.durationMins - b.durationMins : a.price - b.price);
  res.json({ count: flights.length, demo: true, note: demoNote('flight'), flights });
});
router.get('/flights/:id/seats', (req, res) => {
  const flight = db.getById('flights', req.params.id);
  if (!flight) return res.status(404).json({ error: 'Flight not found (search first)' });
  const date = req.query.date;
  if (!date || !isValidDate(date)) return res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' });
  res.json({ flightId: flight.id, date, seats: T.flightSeats(flight, date) });
});

// GET /api/trains?from=SC&to=NDLS&date=&class=3A
router.get('/trains', (req, res) => {
  const from = findStation(req.query.from), to = findStation(req.query.to);
  if (!from || !to) return res.status(400).json({ error: 'from/to must be station codes or cities (see /api/stations)' });
  if (from.code === to.code) return res.status(400).json({ error: 'from and to cannot be the same' });
  const date = req.query.date;
  if (date && !isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  const cls = req.query.class || '3A';
  if (!T.trainClasses.some((c) => c.code === cls)) {
    return res.status(400).json({ error: `class must be one of: ${T.trainClasses.map((c) => c.code).join(', ')}` });
  }
  const trains = persist('trains', T.trainsForRoute(from.code, to.code)).map((t) => {
    const clsObj = (t.classes || []).find((c) => c.code === cls);
    return { ...t, selectedClass: cls, fare: clsObj ? clsObj.fare : null,
      availability: date && clsObj ? T.trainAvailability(t, cls, date) : null };
  });
  res.json({ count: trains.length, demo: true, note: demoNote('train'), trains });
});

// GET /api/hotels?city=Hyderabad&maxPrice=&minRating=&sort=price|rating
router.get('/hotels', (req, res) => {
  const city = T.hotelCities.find((c) => c.toLowerCase() === String(req.query.city || '').toLowerCase());
  if (!city) return res.status(400).json({ error: 'city must be one of /api/hotel-cities' });
  let hotels = persist('hotels', T.hotelsForCity(city));
  if (req.query.maxPrice) hotels = hotels.filter((h) => h.pricePerNight <= Number(req.query.maxPrice));
  if (req.query.minRating) hotels = hotels.filter((h) => h.rating >= Number(req.query.minRating));
  hotels.sort((a, b) => req.query.sort === 'rating' ? b.rating - a.rating : a.pricePerNight - b.pricePerNight);
  res.json({ count: hotels.length, city, demo: true, note: demoNote('hotel'), hotels });
});

// Metro: systems, stations, route+fare
router.get('/metro/systems', (req, res) => {
  const systems = T.metros.map((m) => {
    const stations = [...new Set(m.lines.flatMap((l) => l.stations))];
    const row = { id: `metro-${m.city.toLowerCase().replace(/\s+/g, '-')}`,
      city: m.city, name: m.name, lines: m.lines, stationCount: stations.length };
    if (!db.getById('metros', row.id)) db.insert('metros', { ...row, demo: true });
    return { ...row, stations };
  });
  res.json({ count: systems.length,
    totalStations: systems.reduce((n, s) => n + s.stationCount, 0),
    demo: true, note: demoNote('metro'), systems });
});
router.get('/metro/route', (req, res) => {
  const system = T.metros.find((m) =>
    m.city.toLowerCase() === String(req.query.city || '').toLowerCase());
  if (!system) return res.status(400).json({ error: 'city must be a metro city (see /api/metro/systems)' });
  const route = T.metroRoute(system, String(req.query.from || ''), String(req.query.to || ''));
  if (!route) return res.status(400).json({ error: 'from/to must be two different stations of this system' });
  const pax = Math.min(Math.max(parseInt(req.query.passengers, 10) || 1, 1), 10);
  const type = req.query.type || 'single';
  const unit = type === 'return' ? route.fare * 2 : type === 'daypass' ? 150
    : type === 'smartcard' ? 200 : route.fare;
  res.json({ demo: true, demoTicketWarning: 'DEMO — NOT VALID FOR TRAVEL',
    system: system.name, city: system.city, from: req.query.from, to: req.query.to,
    ticketType: type, passengers: pax, farePerPassenger: unit, total: unit * pax, route });
});

module.exports = router;
