// Compatibility shim: the original JSON store was replaced by db.js
// (node:sqlite with JSON fallback). Kept so older imports keep working.
const db = require('./db');

module.exports = {
  db: {
    get users() { return db.all('users'); },
    get buses() { return db.all('buses'); },
    get bookings() { return db.all('bookings'); },
  },
  save() { /* writes are persisted by db.js on every mutation */ },
  reset() { db.reset(); },
  _db: db,
};
