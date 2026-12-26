// Simple smoke test: starts the app on a random port and checks key flows.
process.env.DB_PATH = require('path').join(__dirname, 'test-db.json');
const fs = require('fs');
try { fs.unlinkSync(process.env.DB_PATH); } catch {}
const app = require('../src/app');

async function main() {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const check = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) process.exitCode = 1; };
  try {
    let r = await fetch(`${base}/health`); check('health', r.status === 200);
    r = await fetch(`${base}/api/buses?from=Hyderabad&to=Varanasi`);
    let data = await r.json(); check('search buses', r.status === 200 && data.count === 1);
    r = await fetch(`${base}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test User', email: 'test@example.com', password: 'secret123' }) });
    data = await r.json(); check('register', r.status === 201 && !!data.token);
    const token = data.token;
    r = await fetch(`${base}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ busId: 'bus-1', date: '2027-01-05', seatNumbers: [1, 2] }) });
    data = await r.json(); check('create booking', r.status === 201 && data.booking.totalPrice === 2998);
    const bookingId = data.booking.id;
    r = await fetch(`${base}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ busId: 'bus-1', date: '2027-01-05', seatNumbers: [1] }) });
    check('double-book blocked', r.status === 409);
    r = await fetch(`${base}/api/bookings/${bookingId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    check('cancel booking', r.status === 200);
  } finally {
    server.close();
    try { fs.unlinkSync(process.env.DB_PATH); } catch {}
  }
}
main();
