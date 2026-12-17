// ============================================================
//  CORS MIDDLEWARE (hardened)
//  Restrict origins in production, allow same-origin in dev
// ============================================================

const cors = require('cors');
const { config } = require('../config/env');

function buildCorsMiddleware() {
  const isProd = process.env.NODE_ENV === 'production';

  const allowedOrigins = (config.CORS_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return cors({
    origin: (origin, callback) => {
      // Same-origin or no origin (curl, server-to-server) — allow
      if (!origin) return callback(null, true);

      // In production, must be in allowlist
      if (isProd && allowedOrigins.length > 0) {
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
      }

      // In development, allow all
      callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type', 'Authorization', 'X-Requested-With',
      'X-Correlation-Id', 'Idempotency-Key', 'X-Webhook-Signature',
    ],
    exposedHeaders: ['X-Correlation-Id', 'X-Total-Count', 'X-RateLimit-Remaining'],
    maxAge: 600,
  });
}

module.exports = { buildCorsMiddleware };
