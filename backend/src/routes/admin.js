const express = require('express');
const crypto = require('crypto');
const db = require('../data/db');
const { requireAdmin } = require('../middleware/auth');
const { resolveCity } = require('../utils');
const { enrich } = require('./bookings');

// Demo admin API — guarded by x-admin-token (see middleware/auth.js).
const router = express.Router();
router.use(requireAdmin);

router.get('/stats', (req, res) => {
  const bookings = db.all('bookings');
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  res.json({
    stats: {
      cities: db.count('cities'), operators: db.count('operators'), buses: db.count('buses'),
      users: db.count('users'), offers: db.count('offers'),
      bookings: bookings.length,
      confirmedBookings: confirmed.length,
      cancelledBookings: bookings.length - confirmed.length,
      payments: db.count('payments'),
      revenue: confirmed.filter((b) => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0),
      bookedValue: confirmed.reduce((s, b) => s + b.totalPrice, 0),
      database: db.kind, demo: true,
    },
  });
});

router.get('/bookings', (req, res) => {
  let bookings = db.all('bookings');
  if (req.query.status) bookings = bookings.filter((b) => b.status === req.query.status);
  bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ count: bookings.length, bookings: bookings.map(enrich) });
});

router.get('/users', (req, res) => {
  const users = db.all('users')
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || null, createdAt: u.createdAt || null }));
  res.json({ count: users.length, users });
});

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function validateBusInput(body, partial) {
  const errors = [];
  const required = ['from', 'to', 'departureTime', 'arrivalTime', 'price'];
  if (!partial) required.forEach((f) => { if (body[f] === undefined || body[f] === '') errors.push(`${f} is required`); });
  ['departureTime', 'arrivalTime'].forEach((f) => {
    if (body[f] !== undefined && !TIME_RE.test(body[f])) errors.push(`${f} must be HH:MM (24h)`);
  });
  if (body.price !== undefined && (!Number.isFinite(Number(body.price)) || Number(body.price) <= 0)) errors.push('price must be a positive number');
  if (body.totalSeats !== undefined && (!Number.isInteger(Number(body.totalSeats)) || Number(body.totalSeats) < 1 || Number(body.totalSeats) > 100)) {
    errors.push('totalSeats must be an integer between 1 and 100');
  }
  if (body.rating !== undefined && (Number(body.rating) < 0 || Number(body.rating) > 5)) errors.push('rating must be between 0 and 5');
  return errors;
}

function busFromInput(body, existing = {}) {
  const fromCity = body.from ? resolveCity(body.from) : null;
  const toCity = body.to ? resolveCity(body.to) : null;
  const category = body.category || body.busType || existing.category || 'AC Seater';
  const dep = body.departureTime || existing.departureTime;
  const arr = body.arrivalTime || existing.arrivalTime;
  const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  let durationMinutes = body.durationMinutes ? Number(body.durationMinutes) : existing.durationMinutes;
  if (!durationMinutes && dep && arr) {
    durationMinutes = toMins(arr) - toMins(dep);
    if (durationMinutes <= 0) durationMinutes += 1440;
  }
  const operator = body.operator || existing.operator || 'BUS360 Partner';
  const opRow = db.findOne('operators', (o) => o.name.toLowerCase() === String(operator).toLowerCase());
  const from = fromCity ? fromCity.name : (body.from || existing.from);
  const to = toCity ? toCity.name : (body.to || existing.to);
  const points = (city, time) => [{ name: `${city} Central Bus Stand`, time }];
  return {
    ...existing,
    operator, operatorId: body.operatorId || (opRow && opRow.id) || existing.operatorId || null,
    from, to,
    fromCode: fromCity ? fromCity.code : (existing.fromCode || null),
    toCode: toCity ? toCity.code : (existing.toCode || null),
    category, busType: category,
    ac: body.ac !== undefined ? !!body.ac : (existing.ac !== undefined ? existing.ac : /^AC|Volvo/i.test(category)),
    departureTime: dep, arrivalTime: arr,
    arrivalDayOffset: body.arrivalDayOffset !== undefined ? Number(body.arrivalDayOffset)
      : (dep && arr && toMins(arr) <= toMins(dep) ? 1 : 0),
    durationMinutes: durationMinutes || 60,
    durationHours: Math.round(((durationMinutes || 60) / 60) * 10) / 10,
    price: body.price !== undefined ? Number(body.price) : existing.price,
    rating: body.rating !== undefined ? Number(body.rating) : (existing.rating || 4.0),
    ratingsCount: body.ratingsCount !== undefined ? Number(body.ratingsCount) : (existing.ratingsCount || 0),
    totalSeats: body.totalSeats !== undefined ? Number(body.totalSeats) : (existing.totalSeats || 40),
    seatLayout: body.seatLayout || existing.seatLayout || (/sleeper/i.test(category) && !/semi/i.test(category) ? '2+1 sleeper' : '2+2 seater'),
    amenities: Array.isArray(body.amenities) ? body.amenities : (existing.amenities || ['Charging Point']),
    boardingPoints: Array.isArray(body.boardingPoints) && body.boardingPoints.length ? body.boardingPoints : (existing.boardingPoints || points(from, dep)),
    droppingPoints: Array.isArray(body.droppingPoints) && body.droppingPoints.length ? body.droppingPoints : (existing.droppingPoints || points(to, arr)),
    demo: true,
  };
}

router.post('/buses', (req, res) => {
  const errors = validateBusInput(req.body || {}, false);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const bus = db.insert('buses', { id: `bus-${crypto.randomUUID().slice(0, 8)}`, ...busFromInput(req.body) });
  res.status(201).json({ bus });
});

router.put('/buses/:id', (req, res) => {
  const existing = db.getById('buses', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Bus not found' });
  const errors = validateBusInput(req.body || {}, true);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const bus = db.update('buses', existing.id, busFromInput(req.body || {}, existing));
  res.json({ bus });
});

router.delete('/buses/:id', (req, res) => {
  if (!db.remove('buses', req.params.id)) return res.status(404).json({ error: 'Bus not found' });
  res.json({ message: 'Bus deleted', id: req.params.id });
});

module.exports = router;
