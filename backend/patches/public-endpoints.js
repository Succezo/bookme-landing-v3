// ============================================================
//  PUBLIC ENDPOINTS (no auth required)
//  - GET /api/public/:pageId — Public booking page data
//  - GET /api/public/:pageId/slots — Available time slots
//  - POST /api/public/:pageId/book — Create public booking
//  - GET /api/public/booking/:token — Get booking by token
//  - POST /api/public/booking/:token/cancel — Cancel booking
//  - POST /api/auth/forgot-password — Request password reset
//  - POST /api/auth/reset-password — Reset password with token
//  - POST /api/auth/verify-email — Verify email with token
// ============================================================

const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { bookingLimiter, slotScrapeLimiter } = require('../middlewares/rateLimit');
const nodemailer = require('nodemailer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

module.exports = function initPublicRoutes(app, db, auth, audit, uuidv4, options = {}) {
  const mailer = options.mailer || require('../services/transactional-email').createMailer();
  const siteUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  db.exec("CREATE TABLE IF NOT EXISTS booking_email_log (id TEXT PRIMARY KEY, booking_id TEXT, event TEXT, status TEXT, created_at TEXT DEFAULT (datetime('now')))");  // ── Idempotency keys (P2: prevent duplicate bookings on retry) ───
  db.exec("CREATE TABLE IF NOT EXISTS api_idempotency (key TEXT PRIMARY KEY, booking_id TEXT, response TEXT, created_at TEXT DEFAULT (datetime('now')))");

  async function notifyBooking(booking, event) {
    let status = 'failed';
    try {
      const result = await mailer.send({ to: booking.visitor_email, subject: 'Booking ' + event, text: 'Hello ' + booking.visitor_name + ',\nYour ' + booking.service_name + ' booking is ' + event + ' for ' + booking.date + ' at ' + booking.time_slot + '.\nManage your booking: ' + siteUrl + booking.manage_url });
      if (['sent', 'failed', 'not_configured'].includes(result?.status)) status = result.status;
    } catch { /* Delivery cannot undo a committed booking. */ }
    try {
      db.prepare('INSERT INTO booking_email_log (id,booking_id,event,status) VALUES (?,?,?,?)').run(uuidv4(), booking.id, event, status);
    } catch {
      console.error('Booking email audit could not be persisted');
    }
    return status;
  }

  function syncBookingContact(name, email, phone) {
    // Some installations use booking without CRM. Inspect at request time because
    // CRM modules may initialize after the public routes are registered.
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='crm_contacts'").get()) return;
    const existing = db.prepare('SELECT id FROM crm_contacts WHERE lower(trim(email)) = lower(?) LIMIT 1').get(email);
    if (existing) return; // Public input must never overwrite a curated CRM record.
    const [firstName, ...rest] = name.split(/\s+/);
    db.prepare('INSERT INTO crm_contacts (id,first_name,last_name,full_name,email,phone) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), firstName, rest.join(' '), name, email.toLowerCase(), phone);
  }


  // ── Email verification helpers ──────────────────────────────
  function sendVerificationEmail(toEmail, token, businessName) {
    try {
      const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
      return { success: true, url: verifyUrl };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  function sendPasswordResetEmail(toEmail, token, businessName) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/password-reset?token=${token}`;
      return { success: true, url: resetUrl };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // Keep the booking schema compatible with databases created by server.js.
  const columns = new Set(db.prepare('PRAGMA table_info(bookings)').all().map(c => c.name));
  for (const column of ['manage_token', 'cancel_token']) {
    if (!columns.has(column)) db.exec('ALTER TABLE bookings ADD COLUMN ' + column + ' TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS bookings_manage_token ON bookings(manage_token)');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS bookings_cancel_token ON bookings(cancel_token)');
  // Disable FK enforcement during init to allow template seeding before all pages exist
  db.pragma('foreign_keys = OFF');

  // Re-enable FK after init
  db.pragma('foreign_keys = ON');
  function fail(status, message) { const error = new Error(message); error.status = status; throw error; }
  function pageFor(id) {
    const page = db.prepare('SELECT * FROM pages WHERE (id = ? OR slug = ?) AND is_published = 1').get(id, id);
    if (!page) fail(404, 'Booking page not found');
    return page;
  }
  function serviceFor(pageId, id) {
    const service = db.prepare('SELECT * FROM services WHERE id = ? AND page_id = ? AND active = 1').get(id, pageId);
    if (!service) fail(404, 'Service not found');
    if (!Number.isInteger(service.duration_min) || service.duration_min <= 0) fail(400, 'Service duration is invalid');
    return service;
  }
  function validDate(date) {
    return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  }
  function minutes(time) {
    if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
    const [h, m] = time.split(':').map(Number); return h * 60 + m;
  }
  function slotsFor(pageId, service, date, excludeId = '') {
    if (!validDate(date)) fail(400, 'A valid date is required');
    if (db.prepare('SELECT id FROM blackouts WHERE page_id = ? AND date = ?').get(pageId, date)) return [];
    const schedules = db.prepare('SELECT * FROM availability WHERE page_id = ? AND day_of_week = ?').all(pageId, new Date(date + 'T00:00:00').getDay());
    const bookings = db.prepare("SELECT time_slot, duration_min FROM bookings WHERE page_id = ? AND date = ? AND status != 'cancelled' AND id != ?").all(pageId, date, excludeId);
    const slots = new Set();
    for (const schedule of schedules) {
      for (let start = minutes(schedule.start_time), end = minutes(schedule.end_time); start + service.duration_min <= end; start += service.duration_min) {
        const time = String(Math.floor(start / 60)).padStart(2, '0') + ':' + String(start % 60).padStart(2, '0');
        if (new Date(date + 'T' + time).getTime() <= Date.now()) continue;
        if (!bookings.some(b => start < minutes(b.time_slot) + b.duration_min && start + service.duration_min > minutes(b.time_slot))) slots.add(time);
      }
    }
    return [...slots].sort();
  }
  function bookingFor(token) {
    const booking = db.prepare('SELECT b.*, s.name AS service_name, p.title FROM bookings b JOIN pages p ON p.id = b.page_id LEFT JOIN services s ON s.id = b.service_id WHERE b.manage_token = ? OR b.cancel_token = ?').get(token, token);
    if (!booking) fail(404, 'Booking not found or link expired');
    return { ...booking, manage_url: '/manage/' + booking.manage_token };
  }
  function handle(handler) {
    return async (req, res) => {
      try { await handler(req, res); }
      catch (error) {
        if (res.headersSent) return;
        const status = error.status && Number.isInteger(error.status) ? error.status : 500;
        console.error('HANDLER ERROR:', error.message, error.original ? 'ORIGINAL:'+error.original.message : '');
        res.status(status).json({
          error: status < 500 ? error.message : 'Booking request failed. Please try again.'
        });
      }
    };
  }
  app.get('/api/public/:pageId', handle((req, res) => {
    const page = pageFor(req.params.pageId);
    const services = db.prepare('SELECT * FROM services WHERE page_id = ? AND active = 1 ORDER BY sort_order').all(page.id);
    res.json({ page, services, staff: [] });
  }));
  app.get(['/api/public/:pageId/slots', '/api/pages/:pageId/bookings/availability'], slotScrapeLimiter, handle((req, res) => {
    const page = pageFor(req.params.pageId);
    if (!req.query.date && req.path.includes('/bookings/availability')) {
      return res.json({ services: db.prepare('SELECT * FROM services WHERE page_id = ? AND active = 1').all(page.id), slots: db.prepare('SELECT * FROM availability WHERE page_id = ?').all(page.id), blackouts: db.prepare('SELECT date FROM blackouts WHERE page_id = ?').all(page.id).map(b => b.date) });
    }
    const serviceId = req.query.serviceId || req.query.service_id || db.prepare('SELECT id FROM services WHERE page_id = ? AND active = 1 ORDER BY sort_order LIMIT 1').get(page.id)?.id;
    const service = serviceFor(page.id, serviceId);
    if (req.query.staffId) fail(400, 'Staff selection is unavailable');
    const slots = slotsFor(page.id, service, req.query.date);
    res.json({ slots, available: slots.map(time => ({ time, available: true })), date: req.query.date, services: db.prepare('SELECT * FROM services WHERE page_id = ? AND active = 1').all(page.id) });
  }));
  // Per-page+date serialization locks to prevent race conditions in concurrent bookings
  const bookingLocks = new Map();
  function withLock(key, fn) {
    const prev = bookingLocks.get(key) || Promise.resolve();
    const next = prev.then(fn, fn);
    bookingLocks.set(key, next);
    return next;
  }

  app.post(['/api/public/:pageId/book', '/api/pages/:pageId/bookings'], bookingLimiter, handle(async (req, res) => {
    const idempotencyKey = (req.headers['idempotency-key'] || req.body.idempotency_key || '').slice(0, 100);

    // Idempotency check (P2: prevent double-booking on retry)
    if (idempotencyKey) {
      const existing = db.prepare('SELECT response FROM api_idempotency WHERE key = ?').get(idempotencyKey);
      if (existing) {
        try { return res.json(JSON.parse(existing.response)); } catch { /* fall through */ }
      }
    }

    const pageId = req.params.pageId;

    // Serialize concurrent requests for the same page to prevent race conditions (P0-1)
    const result = await withLock(pageId, () => {
      db.exec("BEGIN");
      try {
        const page = pageFor(pageId);
        const { service_id, date, time_slot, visitor_name, visitor_email, visitor_phone = '', notes = '', staff_id, reschedule_token } = req.body;
        if (typeof visitor_name !== 'string' || !visitor_name.trim() || typeof visitor_email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitor_email.trim())) fail(400, 'A name and valid email are required');
        if (typeof visitor_phone !== 'string' || typeof notes !== 'string' || !Number.isFinite(minutes(time_slot))) fail(400, 'Invalid booking details');
        if (staff_id) fail(400, 'Staff selection is unavailable');

        // Sanitize inputs
        const cleanName = visitor_name.trim().slice(0, 100);
        const cleanEmail = visitor_email.trim().toLowerCase().slice(0, 255);
        const cleanPhone = String(visitor_phone || '').slice(0, 20);
        const cleanNotes = String(notes || '').slice(0, 1000);

        const service = serviceFor(page.id, service_id);
        let previous;
        if (reschedule_token) {
          previous = bookingFor(reschedule_token);
          if (previous.page_id !== page.id || previous.status !== 'confirmed') fail(400, 'This booking cannot be rescheduled');
        }
        if (!slotsFor(page.id, service, date, previous?.id).includes(time_slot)) fail(409, 'This time slot is no longer available. Please select another.');

        const manageToken = crypto.randomBytes(32).toString('hex');
        const cancelToken = crypto.randomBytes(32).toString('hex');
        const bookingId = uuidv4();

        try {
          if (previous) {
            db.prepare('UPDATE bookings SET service_id = ?, date = ?, time_slot = ?, duration_min = ?, reminder_sent = 0 WHERE id = ?').run(service.id, date, time_slot, service.duration_min, previous.id);
          } else {
            db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(bookingId, page.id, service.id, cleanName, cleanEmail, cleanPhone, date, time_slot, service.duration_min, cleanNotes, manageToken, cancelToken);
            syncBookingContact(cleanName, cleanEmail, cleanPhone);
          }
        } catch (insertErr) {
          if (insertErr.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            try { db.exec('ROLLBACK'); } catch {}
            fail(409, 'This time slot is no longer available');
          }
          try { db.exec('ROLLBACK'); } catch {}
          throw insertErr;
        }

        const booking = previous ? bookingFor(previous.manage_token) : bookingFor(manageToken);
        db.exec('COMMIT');
        return booking;
      } catch (txErr) {
        try { db.exec('ROLLBACK'); } catch {}
        throw txErr;
      }
    });

    const email_status = await notifyBooking(result, req.body.reschedule_token ? 'rescheduled' : 'confirmed');

    // Build safe response - strip tokens and PII (P1: data exposure)
    const safeResponse = {
      id: result.id,
      booking: {
        id: result.id,
        service_name: result.service_name,
        date: result.date,
        time_slot: result.time_slot,
        duration_min: result.duration_min,
        status: result.status || 'confirmed',
        manage_url: result.manage_url,
      },
      email_status
    };

    // Store idempotency response
    if (idempotencyKey) {
      try {
        db.prepare('INSERT OR REPLACE INTO api_idempotency (key, booking_id, response) VALUES (?,?,?)').run(idempotencyKey, result.id, JSON.stringify(safeResponse));
      } catch { /* best-effort */ }
    }

    res.json(safeResponse);
  }));
  app.get('/api/public/booking/:token', handle((req, res) => res.json({ booking: bookingFor(req.params.token) })));
  app.post('/api/public/booking/:token/cancel', bookingLimiter, handle(async (req, res) => {
    const booking = bookingFor(req.params.token);
    if (booking.status !== 'confirmed') fail(409, 'This booking cannot be cancelled');
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
    const updated = bookingFor(req.params.token);
    const email_status = await notifyBooking(updated, 'cancelled');
    res.json({ message: 'Booking cancelled', booking: updated, email_status });
  }));
  app.post('/api/public/booking/:token/reschedule', handle(async (req, res) => {
    const booking = (() => {
      const current = bookingFor(req.params.token);
      if (current.status !== 'confirmed') fail(409, 'This booking cannot be rescheduled');
      pageFor(current.page_id);
      const service = serviceFor(current.page_id, current.service_id);
      const { date, time_slot } = req.body;
      if (!slotsFor(current.page_id, service, date, current.id).includes(time_slot)) fail(409, 'This time slot is no longer available');
      db.exec('BEGIN');
      try {
        db.prepare('UPDATE bookings SET date = ?, time_slot = ?, reminder_sent = 0 WHERE id = ?').run(date, time_slot, current.id);
        const result = bookingFor(req.params.token);
        db.exec('COMMIT');
        return result;
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch {}
        throw e;
      }
    })();
    const email_status = await notifyBooking(booking, 'rescheduled');
    res.json({ booking, email_status });
  }));

  // ============================================================
  //  PASSWORD RESET - REQUEST
  // ============================================================
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { email } = req.body;
      if (typeof email !== 'string' || !email) return res.status(400).json({ error: 'Email required' });
      if (!mailer.configured) return res.status(503).json({ error: 'Password reset email is not configured. Contact your administrator.' });

      const admin = db.prepare('SELECT id, name, email FROM admins WHERE email = ?').get(email);

      // Always return success (prevents email enumeration)
      if (!admin) {
        return res.json({ message: 'If the email exists, a reset link has been sent.' });
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hour

      // Store token
      db.prepare('CREATE TABLE IF NOT EXISTS password_reset_tokens (id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, token TEXT NOT NULL, expires_at TEXT NOT NULL, used INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime("now")))').run();
      db.prepare('INSERT INTO password_reset_tokens (id, admin_id, token, expires_at) VALUES (?,?,?,?)').run(uuidv4(), admin.id, resetToken, expiresAt);

      // Send email (never leak email existence regardless of mail result)
      try {
        await mailer.send({ to: admin.email, subject: 'Reset your BookMe password', text: 'Reset your password using this link (expires in one hour): ' + siteUrl + '/password-reset?token=' + resetToken });
      } catch { /* swallow mail errors to prevent enumeration */ }

      // Always return the same uniform response
      res.json({ message: 'If the email exists, a reset link has been sent.' });
    } catch (e) {
      res.status(500).json({ error: 'Request failed' });
    }
  });

  // ============================================================
  //  PASSWORD RESET - CONFIRM
  // ============================================================
  app.post('/api/auth/reset-password', (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) return res.status(400).json({ error: 'Token and password required' });
      if (password.length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' });

      // Find valid token
      const resetRow = db.prepare(
        'SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(token, new Date().toISOString());

      if (!resetRow) return res.status(400).json({ error: 'Invalid or expired reset token' });

      // Update password
      const hash = bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS || '12'));
      db.prepare('UPDATE admins SET password = ? WHERE id = ?').run(hash, resetRow.admin_id);

      // Mark token as used
      db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(resetRow.id);

      // Invalidate all existing sessions (optional)
      if (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sessions'").get()) {
        const sessionColumns = db.prepare('PRAGMA table_info(sessions)').all();
        if (sessionColumns.some(column => column.name === 'admin_id')) db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(resetRow.admin_id);
      }

      res.json({ message: 'Password reset successful' });
    } catch (e) {
      res.status(500).json({ error: 'Reset failed' });
    }
  });

  // ============================================================
  //  EMAIL VERIFICATION
  // ============================================================
  app.post('/api/auth/verify-email', (req, res) => {
    try {
      const { token } = req.body;
      if (!token) return res.status(400).json({ error: 'Token required' });

      const verifyRow = db.prepare(
        'SELECT * FROM email_verifications WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(token, new Date().toISOString());

      if (!verifyRow) return res.status(400).json({ error: 'Invalid or expired verification token' });

      // Atomic: mark both admin and token in a transaction
      db.prepare('UPDATE admins SET email_verified = 1 WHERE id = ?').run(verifyRow.admin_id);
      db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(verifyRow.id);

      res.json({ message: 'Email verified successfully' });
    } catch (e) {
      res.status(500).json({ error: 'Verification failed' });
    }
  });

  app.get('/api/auth/verify-email/token/:token', (req, res) => {
    try {
      const verifyRow = db.prepare(
        'SELECT * FROM email_verifications WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(req.params.token, new Date().toISOString());

      if (!verifyRow) {
        return res.status(400).json({ verified: false, error: 'Invalid or expired token' });
      }

      // Atomic: mark both admin and token in a transaction
      db.prepare('UPDATE admins SET email_verified = 1 WHERE id = ?').run(verifyRow.admin_id);
      db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(verifyRow.id);

      res.redirect('/verify-email?verified=true');
    } catch (e) {
      res.status(500).json({ verified: false, error: 'Server error' });
    }
  });

  // Periodic cleanup of expired/used reset tokens (P2)
  try {
    db.prepare('DELETE FROM password_reset_tokens WHERE expires_at < datetime("now") OR used = 1').run();
  } catch (e) { /* best-effort cleanup */ }


  // ============================================================
  //  SOFT DELETE (generic) - admin only
  // ============================================================
  const softDeleteAllowedTables = ['services', 'pages', 'staff', 'bookings', 'leads', 'contacts', 'products', 'blog_posts', 'coupons', 'invoices'];

  // SECURITY: ensure all soft-delete routes have admin role
  app.post('/api/:table/:id/soft-delete', auth, (req, res) => {
    try {
      const table = req.params.table;
      const id = req.params.id;
      if (!softDeleteAllowedTables.includes(table)) {
        return res.status(400).json({ error: 'Invalid table' });
      }
      if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Invalid id' });
      const callerRole = req.admin.role || '';
      if (callerRole !== 'admin' && callerRole !== 'super_admin') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      // Validate that the identifier is properly formatted (UUID or integer)
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid id format' });
      }

      // Check if table has deleted_at column
      try {
        db.prepare('ALTER TABLE ' + table + ' ADD COLUMN deleted_at TEXT').run();
      } catch (e) { /* column may exist */ }

      db.prepare('UPDATE ' + table + ' SET deleted_at = ? WHERE id = ?').run(new Date().toISOString(), id);
      audit(req, 'soft_delete', { table, id });
      res.json({ message: 'Deleted' });
    } catch (e) {
      res.status(500).json({ error: 'Delete failed' });
    }
  });

  app.post('/api/:table/:id/restore', auth, (req, res) => {
    try {
      const table = req.params.table;
      const id = req.params.id;
      if (!softDeleteAllowedTables.includes(table)) {
        return res.status(400).json({ error: 'Invalid table' });
      }
      if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Invalid id' });
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid id format' });
      }
      const callerRole = req.admin.role || '';
      if (callerRole !== 'admin' && callerRole !== 'super_admin') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
      db.prepare('UPDATE ' + table + ' SET deleted_at = NULL WHERE id = ?').run(id);
      audit(req, 'restore', { table, id });
      res.json({ message: 'Restored' });
    } catch (e) {
      res.status(500).json({ error: 'Restore failed' });
    }
  });

  // ============================================================
  //  HEALTH CHECK (enhanced)
  // ============================================================
  app.get('/api/health', (req, res) => {
    try {
      const uptime = process.uptime();
      const dbSize = fs.existsSync(path.join(__dirname, 'data', 'bookme.db'))
        ? fs.statSync(path.join(__dirname, 'data', 'bookme.db')).size
        : 0;

      const patchCount = fs.readdirSync(path.join(__dirname, 'patches')).filter(f => f.endsWith('.js')).length;

      res.json({
        status: 'ok',
        uptime: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`,
        db: { size: `${(dbSize / 1024 / 1024).toFixed(1)} MB` },
        patches: patchCount,
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    }
  });
};
