// Provider integration layer — "real-ready" configuration.
// Each module goes live only when its provider keys are present in the
// environment; until then the app serves clearly-labelled demo inventory.
// Secrets are never returned by status(); only configured/not + mode.
const MODULES = {
  bus: { label: 'Bus aggregator (e.g. redBus/AbhiBus partner API, Bitla, IntrCity B2B)',
    keys: ['BUS_API_KEY'], optional: ['BUS_API_BASE_URL'] },
  flight: { label: 'Flight GDS/aggregator (Amadeus, Travelport, TBO, TripJack)',
    keys: ['FLIGHT_API_KEY'], optional: ['FLIGHT_API_SECRET', 'FLIGHT_API_BASE_URL'] },
  train: { label: 'IRCTC-authorised train API (only via IRCTC partner programme)',
    keys: ['TRAIN_API_KEY'], optional: ['TRAIN_API_BASE_URL'] },
  hotel: { label: 'Hotel aggregator (TBO, RateHawk, Hotelbeds, Agoda partner)',
    keys: ['HOTEL_API_KEY'], optional: ['HOTEL_API_SECRET', 'HOTEL_API_BASE_URL'] },
  metro: { label: 'Metro ticketing (city metro corporation / NCMC / ONDC mobility)',
    keys: ['METRO_API_KEY'], optional: ['METRO_API_BASE_URL'] },
  payment: { label: 'Razorpay (test keys work immediately; live needs KYC)',
    keys: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'], optional: ['RAZORPAY_WEBHOOK_SECRET'] },
};
function configured(name) {
  const m = MODULES[name];
  return !!m && m.keys.every((k) => !!process.env[k]);
}
function status() {
  const out = {};
  for (const [name, m] of Object.entries(MODULES)) {
    out[name] = {
      label: m.label,
      configured: configured(name),
      mode: configured(name)
        ? (name === 'payment' && String(process.env.RAZORPAY_KEY_ID).startsWith('rzp_test_')
          ? 'razorpay-test' : 'live-ready')
        : 'demo-data',
      requiredEnv: m.keys, optionalEnv: m.optional,
    };
  }
  return out;
}
module.exports = { MODULES, configured, status };
