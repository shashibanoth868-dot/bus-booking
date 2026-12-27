// Shared deterministic travel data (flights/trains/hotels/metro/govt RTC).
// Single source of truth: frontend/travel-data.js, loaded with a window shim
// so backend search results match the standalone frontend exactly.
// DEMO inventory until provider API keys are configured (see providers.js).
global.window = global.window || {};
require('../../../frontend/travel-data.js');
module.exports = global.window.BUS360_TRAVEL;
