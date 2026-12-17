const fs = require('fs');
const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('crypto');

const db = new Database(':memory:');
db.exec(`
CREATE TABLE IF NOT EXISTS bookings (
  id            TEXT PRIMARY KEY,
  page_id       TEXT NOT NULL,
  service_id    TEXT,
  visitor_name  TEXT,
  visitor_email TEXT,
  visitor_phone TEXT,
  date          TEXT NOT NULL,
  time_slot     TEXT NOT NULL,
  duration_min  INTEGER DEFAULT 30,
  status        TEXT DEFAULT 'confirmed',
  notes         TEXT,
  meet_link     TEXT,
  reminder_sent INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now'))
);
`);

// Don't add manage_token / cancel_token columns - simulate initial state
// Try the insert that the patch is doing
db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");

const tx = db.transaction(() => {
  db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(crypto.randomUUID(), 'p', 's', 'Test', 'test@example.com', '', '2099-01-05', '09:15', 45, '', crypto.randomBytes(32).toString('hex'), crypto.randomBytes(32).toString('hex'));
});
try {
  tx();
} catch (e) {
  console.log('TX ERROR:', e.message, e.code);
}
