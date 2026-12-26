const express = require('express');
const crypto = require('crypto');
const store = require('../data/store');
const { requireAuth } = require('../middleware/auth');
const { bookedSeats } = require('./buses');

const router = express.Router();
router.use(requireAuth);

// POST /api/bookings { busId, date, seatNumbers: [1,2], passengerName }
router.post('/', (req, res) => {
  const { busId, date, seatNumbers, passengerName } = req.body || {};
  if (!busId || !date || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    return res.status(400).json({ error: 'busId, date and non-empty seatNumbers array are required' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  const bus = store.db.buses.find((b) => b.id === busId);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });
  if (new Set(seatNumbers).size !== seatNumbers.length) return res.status(400).json({ error: 'Duplicate seat numbers' });
  if (seatNumbers.some((s) => !Number.isInteger(s) || s < 1 || s > bus.totalSeats)) {
    return res.status(400).json({ error: `Seat numbers must be between 1 and ${bus.totalSeats}` });
  }
  const taken = new Set(bookedSeats(busId, date));
  const conflict = seatNumbers.filter((s) => taken.has(s));
  if (conflict.length) return res.status(409).json({ error: 'Some seats are already booked', conflictSeats: conflict });

  const booking = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    busId, date, seatNumbers,
    passengerName: passengerName || req.user.name,
    totalPrice: bus.price * seatNumbers.length,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };
  store.db.bookings.push(booking);
  store.save();
  res.status(201).json({ booking });
});

router.get('/', (req, res) => {
  const bookings = store.db.bookings.filter((b) => b.userId === req.user.id);
  res.json({ count: bookings.length, bookings });
});

router.get('/:id', (req, res) => {
  const booking = store.db.bookings.find((b) => b.id === req.params.id && b.userId === req.user.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  res.json({ booking });
});

// DELETE /api/bookings/:id  (cancel)
router.delete('/:id', (req, res) => {
  const booking = store.db.bookings.find((b) => b.id === req.params.id && b.userId === req.user.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking already cancelled' });
  booking.status = 'cancelled';
  booking.cancelledAt = new Date().toISOString();
  store.save();
  res.json({ message: 'Booking cancelled', booking });
});

module.exports = router;
