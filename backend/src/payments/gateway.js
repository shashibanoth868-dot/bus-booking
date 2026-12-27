// Payment gateway abstraction for BUS360.
//
// DEMO MODE (default): no real money moves. createPayment() returns a mock
// successful transaction so the booking flow can be demoed end to end.
//
// Razorpay-ready: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the
// environment and replace the demo branch with a Razorpay Orders API call
// (POST https://api.razorpay.com/v1/orders with basic auth key_id:key_secret,
// amount in paise) plus signature verification of the checkout callback.
// Until that is wired and tested with real keys, charges are still NOT
// executed — the response says so explicitly via `demo: true`.
//
// Card data is never accepted or stored by this backend; the route rejects
// any payload that looks like it contains a card number / CVV.
const crypto = require('crypto');

const METHODS = ['upi', 'card', 'netbanking', 'wallet'];

function gatewayMode() {
  return process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? 'razorpay-configured-demo-charge'
    : 'demo';
}

function createPayment({ amount, method, bookingId }) {
  const mode = gatewayMode();
  return {
    transactionId: `txn_demo_${crypto.randomBytes(8).toString('hex')}`,
    provider: mode === 'demo' ? 'demo' : 'razorpay',
    mode,
    demo: true,
    status: 'success',
    amount,
    method,
    bookingId: bookingId || null,
    message: mode === 'demo'
      ? 'Demo payment successful. No real money was charged.'
      : 'Razorpay keys are configured, but live charging is not enabled in this demo build; no real money was charged.',
  };
}

module.exports = { METHODS, createPayment, gatewayMode };

// Razorpay Orders API (test keys => test mode, no real money; live keys =>
// real orders). Returns null when keys are absent (demo fallback upstream).
async function createRazorpayOrder({ amount, receipt }) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency: 'INR',
      receipt: String(receipt || `bus360-${Date.now()}`).slice(0, 40) }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error((data.error && data.error.description) || 'Razorpay order failed');
    err.status = resp.status; throw err;
  }
  return { orderId: data.id, amount: data.amount, currency: data.currency,
    keyId, testMode: keyId.startsWith('rzp_test_') };
}
function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
module.exports.createRazorpayOrder = createRazorpayOrder;
module.exports.verifyRazorpaySignature = verifyRazorpaySignature;
