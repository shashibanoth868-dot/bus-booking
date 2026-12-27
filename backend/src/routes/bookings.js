const express = require('express');
const crypto = require('crypto');
const db = require('../data/db');
const { optionalAuth } = require('../middleware/auth');
const { isValidDate, bookedSeats } = require('../utils');

const router = express.Router();
router.use(optionalAuth); // auth optional: logged-in users or guests with phone

function makePnr() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += alphabet[crypto.randomInt(alphabet.length)];
  return `BUS360${suffix}`;
}

function pointName(point, validPoints, label, res) {
  if (point === undefined || point === null || point === '') return { value: validPoints[0] ? validPoints[0].name : null };
  const name = typeof point === 'string' ? point : point.name;
  const match = validPoints.find((p) => p.name.toLowerCase() === String(name || '').toLowerCase());
  if (!match) {
    res.status(400).json({ error: `Invalid ${label} point`, validPoints: validPoints.map((p) => p.name) });
    return { error: true };
  }
  return { value: match.name };
}

function enrich(booking) {
  const bus = booking.busId ? db.getById('buses', booking.busId) : null;
  return { ...booking, type: booking.type || 'bus', bus: bus || null };
}


// Travel bookings (flight/train/hotel/metro) + frontend-shaped bus bookings.
// Server validates phone/date/total/passengers; inventory is demo until
// provider keys are configured. Idempotent on client-supplied id.
function createTravelBooking(req, res, body) {
  const type = ['flight', 'train', 'hotel', 'metro', 'bus'].includes(body.type) ? body.type : null;
  if (!type) return res.status(400).json({ error: 'type must be bus, flight, train, hotel or metro' });
  if (!body.date || !isValidDate(body.date)) return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
  const total = Number(body.total);
  if (!Number.isFinite(total) || total <= 0) return res.status(400).json({ error: 'total must be a positive number' });
  const phone = body.phone || (req.user && req.user.phone) || null;
  if (!phone || !/^[6-9]\d{9}$/.test(String(phone).replace(/\s/g, ''))) {
    return res.status(400).json({ error: 'valid 10-digit Indian phone is required' });
  }
  const passengers = Array.isArray(body.passengers) ? body.passengers : [];
  if (!passengers.length || passengers.some((x) => !x || !x.name)) {
    return res.status(400).json({ error: 'passengers with names are required' });
  }
  const id = body.id && /^[A-Za-z0-9-]{6,40}$/.test(body.id) ? body.id : makePnr();
  const existing = db.getById('bookings', id);
  if (existing) return res.status(200).json({ booking: existing, duplicate: true });
  const booking = db.insert('bookings', {
    id, pnr: id, type, itemId: body.itemId || body.busId || null,
    userId: req.user ? req.user.id : null,
    busId: type === 'bus' ? (body.busId || null) : null,
    date: body.date, seatNumbers: [], seats: body.seats || [],
    passengers, passengerName: passengers[0].name,
    phone: String(phone), email: body.email || null,
    boardingPoint: body.boarding || null, droppingPoint: body.dropping || null,
    totalPrice: total, total, status: 'confirmed',
    paymentStatus: body.paymentStatus === 'demo-paid' ? 'paid' : 'pending',
    paymentId: null, createdAt: new Date().toISOString(), cancelledAt: null,
    title: body.title || `${body.from || ''} -> ${body.to || ''}`,
    meta: body.meta || '', sub: body.sub || '', details: body.details || {},
    operator: body.operator || '', category: body.category || '',
    from: body.from || '', to: body.to || '',
    departure: body.departure || '', arrival: body.arrival || '',
  });
  return res.status(201).json({ booking, demo: true });
}

// POST /api/bookings
// { busId, date, seatNumbers:[1,2] (or seats), boardingPoint, droppingPoint,
//   passengers:[{name,age,gender,seatNumber}], passengerName, phone, email }
// Bearer token optional; guests must give a phone number.
router.post('/', (req, res) => {
  const body = req.body || {};
  // Flight/train/hotel/metro (and frontend bus sync) use the generic shape.
  if ((body.type && body.type !== 'bus') || (body.type === 'bus' && body.title)) {
    return createTravelBooking(req, res, body);
  }
  if (body.type === 'bus' && body.busId && Array.isArray(body.seats) &&
      body.seats.some((x) => typeof x === 'string')) {
    return createTravelBooking(req, res, body);
  }
  const { busId, date } = body;
  const rawSeats = body.seatNumbers || body.seats;
  if (!busId || !date || !Array.isArray(rawSeats) || rawSeats.length === 0) {
    return res.status(400).json({ error: 'busId, date and non-empty seatNumbers array are required' });
  }
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
  const bus = db.getById('buses', busId);
  if (!bus) return res.status(404).json({ error: 'Bus not found' });

  const seatNumbers = rawSeats.map((s) => (typeof s === 'object' && s !== null ? Number(s.seatNumber) : Number(s)));
  if (seatNumbers.some((s) => !Number.isInteger(s) || s < 1 || s > bus.totalSeats)) {
    return res.status(400).json({ error: `Seat numbers must be integers between 1 and ${bus.totalSeats}` });
  }
  if (new Set(seatNumbers).size !== seatNumbers.length) return res.status(400).json({ error: 'Duplicate seat numbers' });

  const phone = body.phone || (req.user && req.user.phone) || null;
  if (!req.user && !phone) return res.status(400).json({ error: 'phone is required for guest booking (or log in)' });
  if (phone && !/^[+\d][\d\s-]{6,14}$/.test(String(phone))) return res.status(400).json({ error: 'Invalid phone number' });

  const boarding = pointName(body.boardingPoint, bus.boardingPoints || [], 'boarding', res);
  if (boarding.error) return;
  const dropping = pointName(body.droppingPoint, bus.droppingPoints || [], 'dropping', res);
  if (dropping.error) return;

  let passengers = Array.isArray(body.passengers) ? body.passengers : [];
  for (const p of passengers) {
    if (!p || !p.name) return res.status(400).json({ error: 'Each passenger needs a name' });
    if (p.age !== undefined && (!Number.isInteger(Number(p.age)) || Number(p.age) < 0 || Number(p.age) > 120)) {
      return res.status(400).json({ error: 'Passenger age must be between 0 and 120' });
    }
  }
  passengers = passengers.map((p, i) => ({
    name: String(p.name), age: p.age !== undefined ? Number(p.age) : null,
    gender: p.gender || null, seatNumber: p.seatNumber ? Number(p.seatNumber) : seatNumbers[i] || null,
  }));
  const passengerName = body.passengerName || (passengers[0] && passengers[0].name) || (req.user && req.user.name) || 'Guest';
  if (passengers.length === 0) passengers = seatNumbers.map((s) => ({ name: passengerName, age: null, gender: null, seatNumber: s }));

  // Double-booking protection: check + insert run synchronously in this
  // single process, so no other request can interleave between them.
  const taken = new Set(bookedSeats(busId, date));
  const conflict = seatNumbers.filter((s) => taken.has(s));
  if (conflict.length) return res.status(409).json({ error: 'Some seats are already booked', conflictSeats: conflict });

  let pnr = makePnr();
  while (db.getById('bookings', pnr)) pnr = makePnr();
  const total = bus.price * seatNumbers.length; // server-computed, client total ignored
  const booking = db.insert('bookings', {
    id: pnr, pnr,
    userId: req.user ? req.user.id : null,
    busId, date, seatNumbers, seats: seatNumbers, passengers, passengerName,
    phone: phone ? String(phone) : null,
    email: body.email || (req.user && req.user.email) || null,
    boardingPoint: boarding.value, droppingPoint: dropping.value,
    totalPrice: total, total,
    status: 'confirmed', paymentStatus: 'pending', paymentId: null,
    createdAt: new Date().toISOString(), cancelledAt: null,
  });
  res.status(201).json({ booking: enrich(booking) });
});

// GET /api/bookings — mine when authed, otherwise ?phone= lookup for guests
router.get('/', (req, res) => {
  let bookings;
  if (req.user) bookings = db.find('bookings', (b) => b.userId === req.user.id);
  else if (req.query.phone) bookings = db.find('bookings', (b) => b.phone === String(req.query.phone));
  else return res.status(401).json({ error: 'Log in or pass ?phone= to list bookings' });
  bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ count: bookings.length, bookings: bookings.map(enrich) });
});

function findAccessible(req, res) {
  const booking = db.getById('bookings', req.params.id);
  if (!booking) { res.status(404).json({ error: 'Booking not found' }); return null; }
  const phone = req.query.phone || (req.body && req.body.phone);
  const isOwner = req.user && booking.userId === req.user.id;
  const phoneMatch = phone && booking.phone && String(phone) === booking.phone;
  // PNR acts as the ticket reference for guest lookup; account bookings
  // additionally require the owner token or matching phone.
  if (booking.userId && !isOwner && !phoneMatch) {
    res.status(404).json({ error: 'Booking not found' });
    return null;
  }
  return booking;
}

router.get('/:id', (req, res) => {
  const booking = findAccessible(req, res);
  if (booking) res.json({ booking: enrich(booking) });
});

function cancel(req, res) {
  const booking = findAccessible(req, res);
  if (!booking) return;
  if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking already cancelled' });
  const updated = db.update('bookings', booking.id, {
    status: 'cancelled', cancelledAt: new Date().toISOString(),
    paymentStatus: booking.paymentStatus === 'paid' ? 'refund_pending_demo' : booking.paymentStatus,
  });
  res.json({ message: 'Booking cancelled', booking: enrich(updated) });
}
router.post('/:id/cancel', cancel);
router.delete('/:id', cancel); // legacy endpoint, kept working

module.exports = router;
module.exports.enrich = enrich;
