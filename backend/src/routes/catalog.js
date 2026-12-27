const express = require('express');
const db = require('../data/db');

const router = express.Router();

// GET /api/cities?q=hyd  (matches name, state, code or alias like "Bangalore")
router.get('/cities', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let cities = db.all('cities');
  if (q) {
    const score = (c) => {
      const names = [c.display || c.name, c.name, ...(c.aliases || [])].map((x) => x.toLowerCase());
      if (names.some((n) => n === q)) return 100;
      if (names.some((n) => n.startsWith(q))) return 80;
      if (names.some((n) => n.includes(q))) return 55;
      if ((c.district || '').toLowerCase().startsWith(q) || c.state.toLowerCase().startsWith(q)) return 30;
      if (c.code.toLowerCase() === q) return 90;
      return -1;
    };
    cities = cities.map((c) => ({ c, s: score(c) })).filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s || a.c.name.length - b.c.name.length)
      .map((x) => x.c);
  } else {
    cities.sort((a, b) => a.name.localeCompare(b.name));
  }
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || cities.length, 1), 5000);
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
