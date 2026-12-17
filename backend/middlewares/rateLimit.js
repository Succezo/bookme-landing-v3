const { config } = require('../config/env');

const windows = new Map();

function rateLimit({ windowMs = 900000, max = 100, message = 'Too many requests' } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const key = `${ip}:${req.path}`;

    if (!windows.has(key)) {
      windows.set(key, { count: 0, resetAt: Date.now() + windowMs });
    }

    const bucket = windows.get(key);

    if (Date.now() > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = Date.now() + windowMs;
    }

    bucket.count++;

    if (bucket.count > max) {
      return res.status(429).json({ error: message });
    }

    next();
  };
}

const defaultLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX,
});

const authLimiter = rateLimit({
  windowMs: 900000,
  max: 5,
  message: 'Too many login attempts, please try again later',
});

const apiLimiter = rateLimit({
  windowMs: 60000,
  max: 60,
  message: 'API rate limit exceeded',
});

// Public booking endpoints: prevent scraping of slot availability
const bookingLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: 30,
  message: 'Too many booking requests. Please slow down.',
});

// Slot availability scraping: stricter limit
const slotScrapeLimiter = rateLimit({
  windowMs: 60000,
  max: 60,
  message: 'Too many requests. Please try again shortly.',
});

module.exports = { rateLimit, defaultLimiter, authLimiter, apiLimiter, bookingLimiter, slotScrapeLimiter };
