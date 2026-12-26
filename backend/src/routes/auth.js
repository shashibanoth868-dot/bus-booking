const express = require('express');
const crypto = require('crypto');
const store = require('../data/store');
const { hashPassword, verifyPassword, issueToken, requireAuth } = require('../middleware/auth');

const router = express.Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(u) { return { id: u.id, name: u.name, email: u.email }; }

router.post('/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required' });
  if (!emailRe.test(email)) return res.status(400).json({ error: 'Invalid email format' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (store.db.users.some((u) => u.email === email.toLowerCase())) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const { salt, hash } = hashPassword(String(password));
  const user = { id: crypto.randomUUID(), name, email: email.toLowerCase(), salt, passwordHash: hash, tokenHash: null, createdAt: new Date().toISOString() };
  store.db.users.push(user);
  const token = issueToken(user);
  res.status(201).json({ user: publicUser(user), token });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const user = store.db.users.find((u) => u.email === String(email).toLowerCase());
  if (!user || !verifyPassword(String(password), user.salt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = issueToken(user);
  res.json({ user: publicUser(user), token });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
