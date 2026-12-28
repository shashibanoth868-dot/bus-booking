const express = require('express');
const db = require('./data/db');
const authRoutes = require('./routes/auth');
const busRoutes = require('./routes/buses');
const bookingRoutes = require('./routes/bookings');
const catalogRoutes = require('./routes/catalog');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const travelRoutes = require('./routes/travel');
const providers = require('./providers');

const app = express();

// CORS: allows the GitHub Pages frontend (and local dev) to call this API.
// Restrict with CORS_ORIGIN=https://<user>.github.io in production.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-token');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '256kb' }));

function health(req, res) {
  res.json({
    status: 'ok', service: 'BUS360 bus-booking-backend', demo: true,
    database: db.kind,
    counts: { cities: db.count('cities'), operators: db.count('operators'), buses: db.count('buses'),
      flights: db.count('flights'), trains: db.count('trains'), hotels: db.count('hotels'), metros: db.count('metros') },
    providers: providers.status(),
    time: new Date().toISOString(),
  });
}
app.get('/health', health); // legacy
app.get('/api/health', health);
app.get('/', (req, res) => res.json({
  message: 'BUS360 Bus Booking API (demo data)', docs: 'See backend README.md',
  endpoints: [
    'GET /api/health', 'GET /api/cities?q=', 'GET /api/operators', 'GET /api/offers',
    'GET /api/buses?from=&to=&date=&ac=&type=&operator=&maxPrice=&minRating=&sort=',
    'GET /api/buses/:id?date=', 'GET /api/buses/:id/seats?date=',
    'POST /api/auth/register', 'POST /api/auth/login', 'GET /api/auth/me',
    'POST /api/bookings', 'GET /api/bookings', 'GET /api/bookings/:id',
    'POST /api/bookings/:id/cancel', 'DELETE /api/bookings/:id',
    'GET /api/providers', 'GET /api/govt-operators', 'GET /api/airports', 'GET /api/stations',
    'GET /api/flights?from=HYD&to=DEL&date=', 'GET /api/flights/:id/seats?date=',
    'GET /api/trains?from=SC&to=NDLS&date=&class=3A', 'GET /api/hotels?city=Hyderabad',
    'GET /api/location/nearest?lat=&lng=', 'GET /api/hotels/near?lat=&lng=&limit=',
    'GET /api/hotels/:id?lat=&lng=',
    'GET /api/metro/systems', 'GET /api/metro/route?city=Hyderabad&from=&to=',
    'POST /api/payments/demo', 'POST /api/payments/razorpay/order', 'POST /api/payments/razorpay/verify',
    'GET /api/admin/stats', 'GET /api/admin/bookings', 'GET /api/admin/users',
    'POST /api/admin/buses', 'PUT /api/admin/buses/:id', 'DELETE /api/admin/buses/:id',
  ],
}));

app.use('/api', catalogRoutes);
app.use('/api', travelRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
