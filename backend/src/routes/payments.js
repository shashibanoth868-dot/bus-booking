const express = require('express');
const crypto = require('crypto');
const db = require('../data/db');
const { optionalAuth } = require('../middleware/auth');
const gateway = require('../payments/gateway');

const router = express.Router();
router.use(optionalAuth);

// Reject anything that looks like raw card data — this API must never
// receive or store card numbers/CVV (a real gateway checkout handles those).
function containsCardData(value, key = '') {
  if (/cardnumber|card_number|cvv|cvc|expiry|expmonth|expyear/i.test(key)) return true;
  if (typeof value === 'string') {
    const digits = value.replace(/[\s-]/g, '');
    return /^\d{13,19}$/.test(digits);
  }
  if (Array.isArray(value)) return value.some((v) => containsCardData(v));
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([k, v]) => containsCardData(v, k));
  }
  return false;
}

// POST /api/payments/demo { amount, method: upi|card|netbanking|wallet, bookingId? }
// Mock payment only — see src/payments/gateway.js. No card data accepted.
router.post('/demo', (req, res) => {
  const body = req.body || {};
  if (containsCardData(body)) {
    return res.status(400).json({ error: 'Card details must not be sent to this API. Use method "card" without card data; a real gateway checkout collects it securely.' });
  }
  const { bookingId } = body;
  const method = String(body.method || '').toLowerCase();
  if (!gateway.METHODS.includes(method)) {
    return res.status(400).json({ error: `method must be one of: ${gateway.METHODS.join(', ')}` });
  }
  let booking = null;
  if (bookingId) {
    booking = db.getById('bookings', bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Cannot pay for a cancelled booking' });
    if (booking.paymentStatus === 'paid') return res.status(409).json({ error: 'Booking already paid' });
  }
  const amount = body.amount !== undefined ? Number(body.amount) : (booking && booking.totalPrice);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'amount must be a positive number' });
  if (booking && amount !== booking.totalPrice) {
    return res.status(400).json({ error: `amount must equal booking total ${booking.totalPrice}` });
  }

  const result = gateway.createPayment({ amount, method, bookingId });
  const payment = db.insert('payments', {
    id: crypto.randomUUID(),
    bookingId: bookingId || null,
    userId: req.user ? req.user.id : null,
    amount, method, status: result.status, provider: result.provider,
    transactionId: result.transactionId, createdAt: new Date().toISOString(), demo: true,
  });
  if (booking) db.update('bookings', booking.id, { paymentStatus: 'paid', paymentId: payment.id });
  res.status(201).json({ payment, ...result });
});


// POST /api/payments/razorpay/order { amount, bookingId? }
// With Razorpay keys: creates a real order (test mode with rzp_test_ keys).
// Without keys: clearly-labelled demo order so the flow can be tested.
router.post('/razorpay/order', async (req, res) => {
  const amount = Number((req.body || {}).amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }
  try {
    const order = await gateway.createRazorpayOrder({
      amount, receipt: (req.body || {}).bookingId });
    if (!order) {
      return res.json({ demo: true, mode: 'demo',
        orderId: `order_demo_${crypto.randomBytes(6).toString('hex')}`,
        amount: Math.round(amount * 100), currency: 'INR',
        message: 'No Razorpay keys configured — demo order, no real money. ' +
          'Add RAZORPAY_KEY_ID/SECRET (test keys are free) to .env to enable test checkout.' });
    }
    return res.json({ demo: order.testMode, mode: order.testMode ? 'razorpay-test' : 'razorpay-live', ...order });
  } catch (err) {
    return res.status(502).json({ error: `Razorpay order failed: ${err.message}` });
  }
});
router.post('/razorpay/verify', (req, res) => {
  const { orderId, paymentId, signature, bookingId } = req.body || {};
  if (!process.env.RAZORPAY_KEY_SECRET) {
    return res.json({ demo: true, verified: false,
      message: 'No Razorpay secret configured — demo mode, nothing to verify.' });
  }
  const verified = gateway.verifyRazorpaySignature({ orderId, paymentId, signature });
  if (verified && bookingId) {
    const booking = db.getById('bookings', bookingId);
    if (booking) db.update('bookings', booking.id, { paymentStatus: 'paid' });
  }
  res.json({ verified });
});

module.exports = router;
