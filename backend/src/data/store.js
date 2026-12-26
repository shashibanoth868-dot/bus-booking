const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db.json');

const seedBuses = [
  { id: 'bus-1', operator: 'Orange Travels', from: 'Hyderabad', to: 'Varanasi', departureTime: '18:30', arrivalTime: '12:30', durationHours: 18, price: 1499, totalSeats: 40, busType: 'AC Sleeper' },
  { id: 'bus-2', operator: 'TSRTC Garuda', from: 'Hyderabad', to: 'Bengaluru', departureTime: '21:00', arrivalTime: '07:00', durationHours: 10, price: 999, totalSeats: 36, busType: 'AC Seater' },
  { id: 'bus-3', operator: 'VRL Travels', from: 'Hyderabad', to: 'Chennai', departureTime: '20:15', arrivalTime: '08:15', durationHours: 12, price: 1099, totalSeats: 40, busType: 'AC Sleeper' },
  { id: 'bus-4', operator: 'IntrCity SmartBus', from: 'Varanasi', to: 'Lucknow', departureTime: '07:00', arrivalTime: '12:00', durationHours: 5, price: 499, totalSeats: 32, busType: 'AC Seater' },
  { id: 'bus-5', operator: 'Orange Travels', from: 'Bengaluru', to: 'Hyderabad', departureTime: '22:00', arrivalTime: '08:00', durationHours: 10, price: 1049, totalSeats: 36, busType: 'AC Sleeper' },
];

function defaultDb() {
  return { users: [], bookings: [], buses: seedBuses };
}

function load() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const db = JSON.parse(raw);
    if (!Array.isArray(db.buses) || db.buses.length === 0) db.buses = seedBuses;
    db.users = db.users || [];
    db.bookings = db.bookings || [];
    return db;
  } catch {
    return defaultDb();
  }
}

let db = load();

function save() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

module.exports = {
  get db() { return db; },
  save,
  // For tests: reset to a clean in-memory state
  reset() { db = defaultDb(); },
};
