const express = require('express');
const db = require('../data/db');

const router = express.Router();

// GET /api/cities?q=hyd  (matches name, state, code or alias like "Bangalore")
router.get('/cities', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let cities = db.all('cities');
  if (q) {
    cities = cities.filter((c) =>
      c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q) ||
      c.code.toLowerCase() === q || (c.aliases || []).some((a) => a.toLowerCase().includes(q)));
  }
  cities.sort((a, b) => a.name.localeCompare(b.name));
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || cities.length, 1), 500);
  res.json({ count: cities.length, cities: cities.slice(0, limit) });
});

router.get('/operators', (req, res) => {
  const operators = db.all('operators').sort((a, b) => a.name.localeCompare(b.name));
  res.json({ count: operators.length, operators });
});

router.get('/offers', (req, res) => {
  const offers = db.find('offers', (o) => o.active);
  res.json({ count: offers.length, offers });
});

module.exports = router;
