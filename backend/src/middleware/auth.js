const crypto = require('crypto');
const db = require('../data/db');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function issueToken(user) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  db.update('users', user.id, { tokenHash });
  return token;
}

function userFromRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return db.findOne('users', (u) => u.tokenHash === tokenHash);
}

function requireAuth(req, res, next) {
  const user = userFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Missing or invalid Bearer token' });
  req.user = user;
  next();
}

// Attaches req.user when a valid token is present; rejects a present-but-invalid token.
function optionalAuth(req, res, next) {
  if (!req.headers.authorization) { req.user = null; return next(); }
  const user = userFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Invalid or expired token' });
  req.user = user;
  next();
}

// DEMO admin guard: header x-admin-token must match env ADMIN_TOKEN
// (default 'bus360-admin-demo'). Set a real ADMIN_TOKEN before any deployment;
// this is a demo convenience, not production-grade admin auth.
function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_TOKEN || 'bus360-admin-demo';
  const given = req.headers['x-admin-token'] || '';
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Missing or invalid x-admin-token header' });
  }
  next();
}

module.exports = { hashPassword, verifyPassword, issueToken, requireAuth, optionalAuth, requireAdmin, userFromRequest };
