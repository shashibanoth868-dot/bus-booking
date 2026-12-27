const db = require('./data/db');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function isValidDate(s) {
  if (!DATE_RE.test(String(s || ''))) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const today = () => new Date().toISOString().slice(0, 10);

// Resolve a user-typed city ("bangalore", "BLR", "Bengaluru") to the seeded city.
function resolveCity(input) {
  if (!input) return null;
  const q = String(input).trim().toLowerCase();
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const nq = norm(q === 'goa' ? 'panaji' : q === 'bangalore' ? 'bengaluru' : q);
  const exact = db.find('cities', (c) =>
    norm(c.name) === nq || norm(c.display) === nq ||
    (c.aliases || []).some((a) => norm(a) === nq));
  if (exact.length) return exact.sort((a, b) => (a.small ? 1 : 0) - (b.small ? 1 : 0))[0];
  return db.findOne('cities', (c) => c.code.toLowerCase() === q) ||
    db.findOne('cities', (c) => norm(c.display || c.name).startsWith(nq));
}

function bookedSeats(busId, date) {
  return db.find('bookings', (b) => b.busId === busId && b.date === date && b.status === 'confirmed')
    .flatMap((b) => b.seatNumbers || []);
}

// Seat map honouring the bus layout: sleepers get lower/upper decks,
// seaters get rows. Seat numbers stay plain integers (legacy API contract).
function seatMap(bus, date) {
  const booked = new Set(bookedSeats(bus.id, date));
  const sleeper = /sleeper/i.test(bus.seatLayout || bus.category || '') && !/semi/i.test(bus.seatLayout || '');
  const perRow = sleeper ? 3 : 4;
  return Array.from({ length: bus.totalSeats }, (_, i) => {
    const n = i + 1;
    const deck = sleeper ? (n <= Math.ceil(bus.totalSeats / 2) ? 'lower' : 'upper') : 'main';
    return {
      seatNumber: n,
      label: sleeper ? `${deck === 'lower' ? 'L' : 'U'}${deck === 'lower' ? n : n - Math.ceil(bus.totalSeats / 2)}` : String(n),
      deck,
      row: Math.floor(i / perRow) + 1,
      column: (i % perRow) + 1,
      type: sleeper ? 'berth' : 'seat',
      status: booked.has(n) ? 'booked' : 'available',
    };
  });
}

function withAvailability(bus, date) {
  const booked = date ? bookedSeats(bus.id, date) : [];
  return { ...bus, availableSeats: bus.totalSeats - booked.length, bookedSeats: booked };
}

module.exports = { DATE_RE, isValidDate, today, resolveCity, bookedSeats, seatMap, withAvailability };
