const express = require('express');
const crypto = require('crypto');
const db = require('../data/db');
const { hashPassword, verifyPassword, issueToken, requireAuth } = require('../middleware/auth');

const router = express.Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(u) { return { id: u.id, name: u.name, email: u.email, phone: u.phone || null }; }

router.post('/register', (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required' });
  if (!emailRe.test(String(email))) return res.status(400).json({ error: 'Invalid email format' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (phone && !/^[+\d][\d\s-]{6,14}$/.test(String(phone))) return res.status(400).json({ error: 'Invalid phone number' });
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.findOne('users', (u) => u.email === cleanEmail)) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const { salt, hash } = hashPassword(String(password)); // scrypt
  const user = db.insert('users', {
    id: crypto.randomUUID(), name: String(name).trim(), email: cleanEmail,
    phone: phone ? String(phone).trim() : null,
    salt, passwordHash: hash, tokenHash: null, createdAt: new Date().toISOString(),
  });
  const token = issueToken(user);
  res.status(201).json({ user: publicUser(user), token });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const user = db.findOne('users', (u) => u.email === String(email).trim().toLowerCase());
  if (!user || !verifyPassword(String(password), user.salt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = issueToken(user);
  res.json({ user: publicUser(user), token });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
