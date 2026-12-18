const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { config } = require('../config/env');

// ── Token Blacklist (in-memory; safe for single-process) ────
const tokenBlacklist = new Map();

function blacklistToken(decoded) {
  if (!decoded || !decoded.jti || !decoded.exp) return;
  const ttl = decoded.exp * 1000 - Date.now();
  if (ttl <= 0) return;
  tokenBlacklist.set(decoded.jti, decoded.exp);
  const timer = setTimeout(() => tokenBlacklist.delete(decoded.jti), ttl);
  if (timer.unref) timer.unref();
}

function isBlacklisted(jti) {
  if (!jti) return false;
  const exp = tokenBlacklist.get(jti);
  if (!exp) return false;
  if (exp * 1000 < Date.now()) {
    tokenBlacklist.delete(jti);
    return false;
  }
  return true;
}

function hashPassword(password) {
  return bcrypt.hashSync(password, config.BCRYPT_ROUNDS || 12);
}

function comparePassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function generateToken(userId, type = 'access') {
  const secret = type === 'refresh' ? config.REFRESH_TOKEN_SECRET : config.JWT_SECRET;
  const expiry = type === 'refresh' ? config.REFRESH_TOKEN_EXPIRY : config.JWT_EXPIRY;
  const jti = crypto.randomUUID();
  return { token: jwt.sign({ userId, type, jti }, secret, { expiresIn: expiry }), jti };
}

function verifyToken(token, type) {
  type = type || 'access';
  const secret = type === 'refresh' ? config.REFRESH_TOKEN_SECRET : config.JWT_SECRET;
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  // Server-issued admin sessions use id, utility-issued sessions use userId.
  if (decoded.purpose || (decoded.type || 'access') !== type || !(decoded.userId || decoded.id)) {
    throw new Error('Invalid token purpose');
  }
  decoded.userId ??= decoded.id;
  if (decoded.jti && isBlacklisted(decoded.jti)) {
    const err = new Error('Token has been revoked');
    err.name = 'TokenRevokedError';
    throw err;
  }
  return decoded;
}

function generatePasswordResetToken(email) {
  return jwt.sign({ email, purpose: 'password_reset', jti: crypto.randomUUID() }, config.JWT_SECRET, { expiresIn: '1h' });
}

function generateEmailVerificationToken(userId) {
  return jwt.sign({ userId, purpose: 'email_verification', jti: crypto.randomUUID() }, config.JWT_SECRET, { expiresIn: '24h' });
}

function generateApiKey() {
  return 'bookme_' + crypto.randomBytes(24).toString('hex');
}

function generateIdempotencyKey() {
  return crypto.randomUUID();
}

module.exports = {
  hashPassword, comparePassword,
  generateToken, verifyToken,
  generatePasswordResetToken, generateEmailVerificationToken, generateApiKey,
  generateIdempotencyKey,
  blacklistToken, isBlacklisted,
};
