const express = require('express');
const db = require('../data/db');
const seed = require('../data/seed');
const { isValidDate, today, resolveCity, bookedSeats, seatMap, withAvailability } = require('../utils');

const router = express.Router();
const SORTS = {
  price: (a, b) => a.price - b.price,
  departure: (a, b) => a.departureTime.localeCompare(b.departureTime),
  duration: (a, b) => a.durationMinutes - b.durationMinutes,
  rating: (a, b) => b.rating - a.rating,
};

// GET /api/buses?from=Hyderabad&to=Bangalore&date=2027-01-05&ac=true&type=sleeper
//                &operator=VRL&maxPrice=1200&minRating=4&sort=price
router.get('/', (req, res) => {
  const { from, to, date, ac, type, operator, maxPrice, minRating, sort, govt } = req.query;
  if (date && !isValidDate(date)) return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
  if (sort && !SORTS[sort]) return res.status(400).json({ error: `sort must be one of: ${Object.keys(SORTS).join(', ')}` });
  if (ac !== undefined && !['true', 'false'].includes(String(ac).toLowerCase())) {
    return res.status(400).json({ error: 'ac must be true or false' });
  }
  const maxP = maxPrice !== undefined ? Number(maxPrice) : null;
  const minR = minRating !== undefined ? Number(minRating) : null;
  if (maxP !== null && (!Number.isFinite(maxP) || maxP < 0)) return res.status(400).json({ error: 'maxPrice must be a non-negative number' });
  if (minR !== null && (!Number.isFinite(minR) || minR < 0 || minR > 5)) return res.status(400).json({ error: 'minRating must be between 0 and 5' });

  // from/to accept city name, code (HYD) or alias (Bangalore); unknown text
  // falls back to a case-insensitive exact name match (legacy behaviour).
  const fromCity = from ? resolveCity(from) : null;
  const toCity = to ? resolveCity(to) : null;
  // All-route coverage: any supported pair gets deterministic demo buses,
  // generated once and persisted so seat map/booking work by bus id.
  if (fromCity && toCity && fromCity.name !== toCity.name) {
    const existing = db.find('buses', (b) => b.from === fromCity.name && b.to === toCity.name);
    if (!existing.length) {
      seed.generateRouteBuses(fromCity, toCity).forEach((b) => {
        if (!db.getById('buses', b.id)) db.insert('buses', b);
      });
    }
  }
  let buses = db.all('buses');
  if (from) buses = buses.filter((b) => (fromCity ? b.from === fromCity.name : b.from.toLowerCase() === String(from).toLowerCase()));
  if (to) buses = buses.filter((b) => (toCity ? b.to === toCity.name : b.to.toLowerCase() === String(to).toLowerCase()));
  if (ac !== undefined) buses = buses.filter((b) => b.ac === (String(ac).toLowerCase() === 'true'));
  if (type) buses = buses.filter((b) => b.category.toLowerCase().includes(String(type).toLowerCase()));
  if (operator) {
    const q = String(operator).toLowerCase();
    buses = buses.filter((b) => b.operatorId === operator || b.operator.toLowerCase().includes(q));
  }
  if (govt !== undefined) {
    const govtNames = new Set(seed.GOVT_OPERATORS.map((g) => g.name));
    const wantGovt = ['true', '1', 'yes'].includes(String(govt).toLowerCase());
    buses = buses.filter((b) => govtNames.has(b.operator) === wantGovt);
  }
  if (maxP !== null) buses = buses.filter((b) => b.price <= maxP);
  if (minR !== null) buses = buses.filter((b) => b.rating >= minR);
  buses.sort(SORTS[sort] || SORTS.departure);
  res.json({ count: buses.length, date: date || null, buses: buses.map((b) => ({ ...withAvailability(b, date), govt: seed.GOVT_OPERATORS.some((g) => g.name === b.operator) })) });
});

// GET /api/buses/:id?date=YYYY-MM-DD — details + boarding/dropping + seat map
router.get('/:id', (req, res) => {
  const bus = db.getById('buses', req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });
  const date = req.query.date || today();
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
  const seats = seatMap(bus, date);
  res.json({
    bus: {
      ...withAvailability(bus, date),
      date,
      seatMap: seats,
      seats, // alias
    },
  });
});

// GET /api/buses/:id/seats?date=2027-01-05  (legacy endpoint, kept working)
router.get('/:id/seats', (req, res) => {
  const bus = db.getById('buses', req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });
  const date = req.query.date;
  if (!date) return res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' });
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
  const seats = seatMap(bus, date);
  res.json({
    busId: bus.id, date, totalSeats: bus.totalSeats,
    availableSeats: seats.filter((s) => s.status === 'available').length,
    bookedSeats: bookedSeats(bus.id, date),
    seats,
  });
});

module.exports = router;
module.exports.bookedSeats = bookedSeats;
