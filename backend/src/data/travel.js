// Shared deterministic travel data (flights/trains/hotels/metro/govt RTC).
// Copy of frontend/travel-data.js kept inside backend so the deployed
// backend (Vercel, backend folder only) can load it. DEMO inventory
// until provider API keys are configured (see providers.js).
global.window = global.window || {};
require('./travel-data.js');
module.exports = global.window.BUS360_TRAVEL;
