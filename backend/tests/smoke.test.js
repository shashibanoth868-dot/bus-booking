// BUS360 smoke/integration test: starts the app on a random port against a
// throwaway temp database (never the real seed DB) and checks key flows.
const fs = require('fs');
const os = require('os');
const path = require('path');
process.env.DB_PATH = path.join(os.tmpdir(), `bus360-test-${process.pid}.sqlite`);
process.env.ADMIN_TOKEN = 'test-admin-token';
for (const suffix of ['', '-wal', '-shm', '-journal']) {
  try { fs.unlinkSync(process.env.DB_PATH + suffix); } catch {}
}
const app = require('../src/app');
const db = require('../src/data/db');

let passed = 0; let failed = 0;
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ` ${extra}`}`);
  if (cond) passed += 1; else { failed += 1; process.exitCode = 1; }
};

async function main() {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, url, { body, token, admin } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (admin) headers['x-admin-token'] = admin;
    const r = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await r.json(); } catch {}
    return { status: r.status, data, headers: r.headers };
  };
  try {
    check('database is sqlite', db.kind === 'sqlite', db.kind);

    let r = await call('GET', '/api/health');
    check('GET /api/health', r.status === 200 && r.data.status === 'ok' && r.data.counts.buses >= 200, JSON.stringify(r.data));
    r = await call('GET', '/health');
    check('legacy GET /health', r.status === 200);
    check('CORS header present', r.headers.get('access-control-allow-origin') === '*');

    r = await call('GET', '/api/cities?q=hyd');
    check('cities search hyd -> Hyderabad', r.status === 200 && r.data.cities.some((c) => c.name === 'Hyderabad'));
    r = await call('GET', '/api/cities?q=bangalore');
    check('cities alias bangalore -> Bengaluru', r.data.cities.some((c) => c.name === 'Bengaluru'));
    r = await call('GET', '/api/cities');
    check('cities count >= 80', r.data.count >= 80, `count=${r.data.count}`);
    r = await call('GET', '/api/operators');
    check('operators count >= 15', r.data.count >= 15, `count=${r.data.count}`);
    r = await call('GET', '/api/offers');
    check('offers listed', r.status === 200 && r.data.count >= 5);

    r = await call('GET', '/api/buses?from=Hyderabad&to=Bangalore&date=2027-01-05');
    check('bus search Hyd->Bangalore(alias)', r.status === 200 && r.data.count >= 5, `count=${r.data && r.data.count}`);
    const firstBus = r.data.buses[0];
    check('bus fields', !!(firstBus.operator && firstBus.departureTime && firstBus.price > 0 && firstBus.category && firstBus.boardingPoints.length));
    r = await call('GET', '/api/buses?from=Hyderabad&to=Varanasi');
    check('legacy search Hyd->Varanasi', r.status === 200 && r.data.count >= 1);

    r = await call('GET', '/api/buses?from=Hyderabad&to=Bengaluru&ac=true&sort=price');
    check('filter ac=true + sort price', r.data.buses.every((b) => b.ac) &&
      r.data.buses.every((b, i, a) => i === 0 || a[i - 1].price <= b.price));
    r = await call('GET', '/api/buses?from=Hyderabad&to=Bengaluru&type=sleeper&maxPrice=2000&minRating=3.5&sort=rating');
    check('filter type/maxPrice/minRating + sort rating', r.data.buses.length > 0 &&
      r.data.buses.every((b) => /sleeper/i.test(b.category) && b.price <= 2000 && b.rating >= 3.5) &&
      r.data.buses.every((b, i, a) => i === 0 || a[i - 1].rating >= b.rating));
    r = await call('GET', '/api/buses?from=Hyderabad&to=Bengaluru&ac=false');
    check('filter ac=false (boolean round-trip)', r.data.buses.length > 0 &&
      r.data.buses.every((b) => b.ac === false && b.category.startsWith('Non-AC')));
    r = await call('GET', '/api/buses?sort=duration');
    check('sort duration', r.data.buses.every((b, i, a) => i === 0 || a[i - 1].durationMinutes <= b.durationMinutes));
    r = await call('GET', '/api/buses?sort=departure&operator=VRL');
    check('filter operator', r.data.count > 0 && r.data.buses.every((b) => b.operator.includes('VRL')));
    r = await call('GET', '/api/buses?date=not-a-date');
    check('invalid date rejected', r.status === 400);
    r = await call('GET', '/api/buses?sort=bogus');
    check('invalid sort rejected', r.status === 400);

    r = await call('GET', `/api/buses/${firstBus.id}?date=2027-01-05`);
    check('bus detail seat map + points', r.status === 200 &&
      r.data.bus.seatMap.length === r.data.bus.totalSeats &&
      r.data.bus.boardingPoints.length >= 1 && r.data.bus.droppingPoints.length >= 1 &&
      r.data.bus.availableSeats === r.data.bus.totalSeats);
    r = await call('GET', `/api/buses/${firstBus.id}/seats?date=2027-01-05`);
    check('legacy seats endpoint', r.status === 200 && r.data.seats.length === firstBus.totalSeats);
    r = await call('GET', '/api/buses/nope');
    check('unknown bus 404', r.status === 404);

    r = await call('POST', '/api/auth/register', { body: { name: 'Test User', email: 'test@example.com', password: 'secret123', phone: '9876543210' } });
    check('register', r.status === 201 && !!r.data.token, JSON.stringify(r.data));
    const token = r.data.token;
    r = await call('POST', '/api/auth/register', { body: { name: 'Dup', email: 'test@example.com', password: 'secret123' } });
    check('duplicate email 409', r.status === 409);
    r = await call('POST', '/api/auth/login', { body: { email: 'test@example.com', password: 'wrong-pass' } });
    check('login wrong password 401', r.status === 401);
    r = await call('POST', '/api/auth/login', { body: { email: 'test@example.com', password: 'secret123' } });
    check('login', r.status === 200 && !!r.data.token);
    const token2 = r.data.token;
    r = await call('GET', '/api/auth/me', { token: token2 });
    check('GET /api/auth/me', r.status === 200 && r.data.user.email === 'test@example.com');
    r = await call('GET', '/api/auth/me');
    check('me without token 401', r.status === 401);

    const boarding = firstBus.boardingPoints[0].name;
    r = await call('POST', '/api/bookings', {
      token: token2,
      body: {
        busId: firstBus.id, date: '2027-01-05', seatNumbers: [1, 2], boardingPoint: boarding,
        passengers: [{ name: 'Test User', age: 20, gender: 'M', seatNumber: 1 }, { name: 'Friend', age: 21, seatNumber: 2 }],
      },
    });
    check('create booking', r.status === 201 && r.data.booking.totalPrice === firstBus.price * 2, JSON.stringify(r.data));
    check('PNR-style id', /^BUS360[A-Z0-9]{6}$/.test(r.data.booking.id), r.data.booking.id);
    const bookingId = r.data.booking.id;

    r = await call('POST', '/api/bookings', { token: token2, body: { busId: firstBus.id, date: '2027-01-05', seatNumbers: [1] } });
    check('double-book blocked 409', r.status === 409 && r.data.conflictSeats.includes(1));
    r = await call('GET', `/api/buses/${firstBus.id}?date=2027-01-05`);
    check('seat map shows booked seats', r.data.bus.seatMap.filter((s) => s.status === 'booked').length === 2 &&
      r.data.bus.availableSeats === firstBus.totalSeats - 2);

    r = await call('POST', '/api/bookings', { body: { busId: firstBus.id, date: '2027-01-05', seats: [3], passengerName: 'Guest', phone: '9000000001' } });
    check('guest booking with phone', r.status === 201, JSON.stringify(r.data));
    const guestBookingId = r.data.booking.id;
    r = await call('POST', '/api/bookings', { body: { busId: firstBus.id, date: '2027-01-05', seatNumbers: [4] } });
    check('guest booking without phone 400', r.status === 400);
    r = await call('GET', '/api/bookings?phone=9000000001');
    check('list bookings by phone', r.status === 200 && r.data.bookings.some((b) => b.id === guestBookingId));
    r = await call('GET', '/api/bookings', { token: token2 });
    check('list my bookings', r.status === 200 && r.data.bookings.some((b) => b.id === bookingId));
    r = await call('GET', `/api/bookings/${bookingId}`, { token: token2 });
    check('get booking by id', r.status === 200 && r.data.booking.pnr === bookingId);

    r = await call('POST', '/api/payments/demo', { token: token2, body: { bookingId, amount: firstBus.price * 2, method: 'upi' } });
    check('demo payment upi', r.status === 201 && r.data.status === 'success' && r.data.demo === true && !!r.data.transactionId, JSON.stringify(r.data));
    r = await call('GET', `/api/bookings/${bookingId}`, { token: token2 });
    check('booking marked paid', r.data.booking.paymentStatus === 'paid');
    r = await call('POST', '/api/payments/demo', { body: { amount: 500, method: 'card', cardNumber: '4111111111111111', cvv: '123' } });
    check('card number rejected', r.status === 400, `status=${r.status}`);
    r = await call('POST', '/api/payments/demo', { body: { amount: 500, method: 'bitcoin' } });
    check('invalid payment method 400', r.status === 400);

    r = await call('POST', `/api/bookings/${guestBookingId}/cancel`, { body: { phone: '9000000001' } });
    check('cancel booking (POST)', r.status === 200 && r.data.booking.status === 'cancelled');
    r = await call('POST', '/api/bookings', { body: { busId: firstBus.id, date: '2027-01-05', seatNumbers: [3], phone: '9000000002', passengerName: 'Again' } });
    check('cancelled seat can be rebooked', r.status === 201);
    const rebookedId = r.data.booking.id;
    r = await call('DELETE', `/api/bookings/${rebookedId}?phone=9000000002`);
    check('cancel booking (legacy DELETE)', r.status === 200);

    r = await call('GET', '/api/admin/stats');
    check('admin without token 401', r.status === 401);
    r = await call('GET', '/api/admin/stats', { admin: 'test-admin-token' });
    check('admin stats', r.status === 200 && r.data.stats.buses >= 200 && r.data.stats.cities >= 80 && r.data.stats.revenue === firstBus.price * 2, JSON.stringify(r.data));
    r = await call('GET', '/api/admin/bookings', { admin: 'test-admin-token' });
    check('admin bookings', r.status === 200 && r.data.count >= 3);
    r = await call('POST', '/api/admin/buses', {
      admin: 'test-admin-token',
      body: { operator: 'Orange Travels', from: 'Hyderabad', to: 'Vijayawada', departureTime: '06:00', arrivalTime: '11:30', price: 599, category: 'AC Seater', totalSeats: 40 },
    });
    check('admin add bus', r.status === 201 && !!r.data.bus.id, JSON.stringify(r.data));
    const newBusId = r.data.bus.id;
    r = await call('PUT', `/api/admin/buses/${newBusId}`, { admin: 'test-admin-token', body: { price: 649 } });
    check('admin update bus', r.status === 200 && r.data.bus.price === 649);
    r = await call('DELETE', `/api/admin/buses/${newBusId}`, { admin: 'test-admin-token' });
    check('admin delete bus', r.status === 200);
    r = await call('GET', `/api/buses/${newBusId}`);
    check('deleted bus 404', r.status === 404);


    // All-route coverage: previously-empty pairs now return generated buses.
    for (const [f, t] of [['Hyderabad', 'Delhi'], ['Chennai', 'Mumbai'], ['Kolkata', 'Chennai'],
      ['Vijayawada', 'Pune'], ['Guwahati', 'Delhi'], ['Leh', 'Port Blair']]) {
      r = await call('GET', `/api/buses?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}&date=2027-01-05`);
      check(`all-route search ${f}->${t}`, r.status === 200 && r.data.count >= 5 &&
        r.data.buses.every((b) => b.from === f && b.to === t && b.price > 0 && b.boardingPoints.length),
        `count=${r.data && r.data.count}`);
    }
    r = await call('GET', '/api/buses?from=Hyderabad&to=Delhi&date=2027-01-05');
    const genIds = r.data.buses.map((b) => b.id).join(',');
    const genBus = r.data.buses[0];
    r = await call('GET', '/api/buses?from=Hyderabad&to=Delhi&date=2027-01-06');
    check('generated route stable ids (persisted)', r.data.buses.map((b) => b.id).join(',') === genIds);
    r = await call('GET', `/api/buses/${genBus.id}?date=2027-01-05`);
    check('generated bus detail + seat map', r.status === 200 && r.data.bus.seatMap.length === genBus.totalSeats);
    r = await call('POST', '/api/bookings', {
      body: { busId: genBus.id, date: '2027-01-05', seatNumbers: [1], phone: '9000000003', passengerName: 'Gen Route' },
    });
    check('booking on generated route', r.status === 201 && /^BUS360[A-Z0-9]{6}$/.test(r.data.booking.id), JSON.stringify(r.data));
    const genBookingId = r.data.booking.id;
    r = await call('POST', `/api/bookings/${genBookingId}/cancel`, { body: { phone: '9000000003' } });
    check('cancel generated-route booking', r.status === 200 && r.data.booking.status === 'cancelled');


    // ---- travel modules: govt RTC, flights, trains, hotels, metro ----
    r = await call('GET', '/api/govt-operators');
    check('govt operators list (37 RTCs)', r.status === 200 && r.data.count === 37 &&
      r.data.operators.some((g) => g.name === 'TSRTC') &&
      r.data.operators.some((g) => g.name === 'APSRTC'), `count=${r.data && r.data.count}`);
    r = await call('GET', '/api/buses?from=Hyderabad&to=Bengaluru&govt=true&date=2027-01-05');
    check('govt bus filter returns RTC buses', r.status === 200 && r.data.count >= 1 &&
      r.data.buses.every((b) => b.govt === true), `count=${r.data && r.data.count}`);
    r = await call('GET', '/api/providers');
    check('providers status demo without keys', r.status === 200 &&
      r.data.providers.flight.mode === 'demo-data' && !JSON.stringify(r.data).includes('SECRET='));
    r = await call('GET', '/api/flights?from=HYD&to=DEL&date=2027-01-05');
    check('flights HYD->DEL', r.status === 200 && r.data.count >= 5 &&
      r.data.flights.every((f) => f.price > 0 && f.flightNo), `count=${r.data && r.data.count}`);
    const flight = r.data.flights[0];
    r = await call('GET', `/api/flights/${flight.id}/seats?date=2027-01-05`);
    check('flight seat map', r.status === 200 && r.data.seats.length === 180);
    r = await call('GET', '/api/trains?from=SC&to=NDLS&date=2027-01-05&class=3A');
    check('trains SC->NDLS with fare+availability', r.status === 200 && r.data.count >= 5 &&
      r.data.trains.every((t) => t.fare > 0 && t.availability && t.classes.some((c) => c.code === 'SL' && c.fare > 0)),
      `count=${r.data && r.data.count}`);
    r = await call('GET', '/api/hotels?city=Hyderabad');
    check('hotels Hyderabad', r.status === 200 && r.data.count === 10 &&
      r.data.hotels.every((h) => h.pricePerNight > 0 && h.rooms.length === 3));
    r = await call('GET', '/api/location/nearest?lat=17.385&lng=78.487');
    check('nearest city Hyderabad', r.status === 200 && r.data.nearestCity.name === 'Hyderabad' &&
      r.data.nearestHotelCity.name === 'Hyderabad', JSON.stringify(r.data));
    r = await call('GET', '/api/location/nearest');
    check('nearest city rejects missing coords', r.status === 400);
    r = await call('GET', '/api/hotels/near?lat=17.385&lng=78.487&limit=20');
    check('hotels near Hyderabad sorted by distance', r.status === 200 && r.data.count === 20 &&
      r.data.hotels.slice(0, 10).every((h) => h.city === 'Hyderabad') &&
      r.data.hotels.every((h, i) => i === 0 || r.data.hotels[i - 1].distanceKm <= h.distanceKm) &&
      r.data.hotels[0].distanceKm <= 1, JSON.stringify(r.data && r.data.hotels && r.data.hotels[0]));
    const nearHotel = r.data.hotels[0];
    check('near hotel has demo phone/photos/maps', /^1800 419 \d{4}$/.test(nearHotel.phone) &&
      nearHotel.photos.length === 5 && nearHotel.mapsUrl.startsWith('https://www.google.com/maps/search/?api=1&query=') &&
      nearHotel.directionsUrl.includes('origin=17.385,78.487'));
    r = await call('GET', `/api/hotels/${nearHotel.id}?lat=17.385&lng=78.487`);
    check('hotel detail API', r.status === 200 && r.data.hotel.id === nearHotel.id &&
      r.data.hotel.description.length > 20 && r.data.hotel.policies.length >= 3 &&
      r.data.hotel.rooms.length === 3 && r.data.hotel.distanceKm <= 1);
    r = await call('GET', '/api/hotels/NOPE-404');
    check('hotel detail 404', r.status === 404);
    r = await call('GET', '/api/hotels/near');
    check('hotels near rejects missing coords', r.status === 400);
    r = await call('GET', '/api/metro/systems');
    check('metro systems + stations', r.status === 200 && r.data.count >= 15 &&
      r.data.totalStations > 500, `systems=${r.data && r.data.count} stations=${r.data && r.data.totalStations}`);
    r = await call('GET', '/api/metro/route?city=Hyderabad&from=Miyapur&to=Raidurg&passengers=2');
    check('metro route fare + interchange', r.status === 200 && r.data.total === r.data.farePerPassenger * 2 &&
      r.data.route.interchanges.includes('Ameerpet') && r.data.demoTicketWarning.includes('NOT VALID'),
      JSON.stringify(r.data && r.data.route));
    // travel booking create -> list by phone -> cancel (each type)
    for (const type of ['flight', 'train', 'hotel', 'metro']) {
      r = await call('POST', '/api/bookings', { body: {
        type, date: '2027-01-05', total: 1234, phone: '9000000010',
        title: `${type} test`, passengers: [{ name: 'Test User', age: 21, gender: 'Male' }],
        paymentStatus: 'demo-paid' } });
      check(`${type} booking created`, r.status === 201 && r.data.booking.type === type,
        JSON.stringify(r.data));
      const bid = r.data.booking.id;
      r = await call('POST', `/api/bookings/${bid}/cancel`, { body: { phone: '9000000010' } });
      check(`${type} booking cancelled`, r.status === 200 && r.data.booking.status === 'cancelled');
    }
    r = await call('POST', '/api/bookings', { body: {
      type: 'flight', date: '2027-01-05', total: 100, phone: '123',
      passengers: [{ name: 'X Y' }] } });
    check('travel booking rejects bad phone', r.status === 400);
    r = await call('POST', '/api/payments/razorpay/order', { body: { amount: 499 } });
    check('razorpay demo order without keys', r.status === 200 && r.data.demo === true &&
      r.data.orderId.startsWith('order_demo_'));

    // Small towns/villages: Hyderabad -> Utnoor and friends must work.
    r = await call('GET', '/api/cities?q=utn&limit=12');
    check('cities search utn finds Utnoor', r.status === 200 &&
      r.data.cities.some((c) => c.name === 'Utnoor' && c.district === 'Adilabad'),
      JSON.stringify(r.data && r.data.cities && r.data.cities.slice(0, 3)));
    r = await call('GET', '/api/cities?limit=5000');
    check('cities count >3000', r.data.count > 3000, String(r.data.count));
    for (const [a, b] of [['Hyderabad', 'Utnoor'], ['Utnoor', 'Hyderabad'],
        ['Hyderabad', 'Asifabad'], ['Utnoor', 'Ichoda'], ['Pune', 'Satara']]) {
      r = await call('GET', `/api/buses?from=${encodeURIComponent(a)}&to=${encodeURIComponent(b)}`);
      check(`buses ${a}->${b}`, r.status === 200 && r.data.count >= 6 &&
        r.data.buses.some((x) => x.govt), JSON.stringify(r.data && r.data.count));
    }
    r = await call('GET', '/api/buses?from=Hyderabad&to=Utnur');
    check('alias Utnur resolves to Utnoor buses', r.data.count >= 6 &&
      r.data.buses.every((x) => x.to === 'Utnoor'));

    // JSON fallback: a fresh process with a .json DB_PATH must seed + serve.
    const { execFileSync } = require('child_process');
    const jsonDb = path.join(os.tmpdir(), `bus360-test-${process.pid}.json`);
    try { fs.unlinkSync(jsonDb); } catch {}
    const out = execFileSync(process.execPath, ['-e',
      "const db=require('./src/data/db'); console.log(db.kind, db.count('cities'), db.count('buses'));",
    ], { cwd: path.join(__dirname, '..'), env: { ...process.env, DB_PATH: jsonDb }, encoding: 'utf8' });
    check('JSON fallback seeds', /^json \d+ \d+/.test(out.trim()), out.trim());
    try { fs.unlinkSync(jsonDb); } catch {}
  } finally {
    server.close();
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try { fs.unlinkSync(process.env.DB_PATH + suffix); } catch {}
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
}
main().catch((err) => { console.error(err); process.exitCode = 1; });
