const crypto = require('crypto');
const store = require('../data/store');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}

function issueToken(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  store.save();
  return token;
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing Bearer token' });
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = store.db.users.find((u) => u.tokenHash === tokenHash);
  if (!user) return res.status(401).json({ error: 'Invalid or expired token' });
  req.user = user;
  next();
}

module.exports = { hashPassword, verifyPassword, issueToken, requireAuth };
