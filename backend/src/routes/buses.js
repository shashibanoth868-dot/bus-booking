const express = require('express');
const store = require('../data/store');

const router = express.Router();

function bookedSeats(busId, date) {
  return store.db.bookings
    .filter((b) => b.busId === busId && b.date === date && b.status === 'confirmed')
    .flatMap((b) => b.seatNumbers);
}

function withAvailability(bus, date) {
  const booked = date ? bookedSeats(bus.id, date) : [];
  return { ...bus, availableSeats: bus.totalSeats - booked.length };
}

// GET /api/buses?from=Hyderabad&to=Varanasi&date=2027-01-05
router.get('/', (req, res) => {
  const { from, to, date } = req.query;
  let buses = store.db.buses;
  if (from) buses = buses.filter((b) => b.from.toLowerCase() === String(from).toLowerCase());
  if (to) buses = buses.filter((b) => b.to.toLowerCase() === String(to).toLowerCase());
  res.json({ count: buses.length, buses: buses.map((b) => withAvailability(b, date)) });
});

router.get('/:id', (req, res) => {
  const bus = store.db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });
  res.json({ bus: withAvailability(bus, req.query.date) });
});

// GET /api/buses/:id/seats?date=2027-01-05
router.get('/:id/seats', (req, res) => {
  const bus = store.db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });
  const date = req.query.date;
  if (!date) return res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' });
  const booked = new Set(bookedSeats(bus.id, date));
  const seats = Array.from({ length: bus.totalSeats }, (_, i) => ({
    seatNumber: i + 1,
    status: booked.has(i + 1) ? 'booked' : 'available',
  }));
  res.json({ busId: bus.id, date, totalSeats: bus.totalSeats, availableSeats: seats.filter((s) => s.status === 'available').length, seats });
});

module.exports = router;
module.exports.bookedSeats = bookedSeats;
