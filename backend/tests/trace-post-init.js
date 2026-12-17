const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const { randomUUID } = require('node:crypto');

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const publicSource = fs.readFileSync(path.join(__dirname, '..', 'patches', 'public-endpoints.js'), 'utf8');

function extractTable(source, tableName) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const marker = 'CREATE TABLE IF NOT EXISTS ' + tableName + ' (';
  const idx = text.indexOf(marker);
  if (idx < 0) return null;
  const rest = text.substring(idx);
  const closeIdx = rest.indexOf('\n);');
  if (closeIdx < 0) return null;
  return marker + rest.substring(marker.length, closeIdx + 3);
}

const db = new Database(':memory:');
['pages','services','bookings','availability','blackouts'].forEach(t => {
  const sql = extractTable(serverSource, t);
  if (sql) db.exec(sql);
});

// Before init
const colsBefore = db.prepare("PRAGMA table_info('bookings')").all().map(c => c.name);
console.log('columns BEFORE init:', colsBefore);

// Run initPublicRoutes to trigger ALTER TABLE
const init = require('../patches/public-endpoints');
const express = require('express');
const app = express();
app.use(express.json());

// Dummy args
init(app, db, (req, res, next) => next(), () => {}, randomUUID, {
  mailer: { configured: false, send: async (msg) => ({ status: 'not_configured' }) }
});

// After init
const colsAfter = db.prepare("PRAGMA table_info('bookings')").all().map(c => c.name);
console.log('columns AFTER init:', colsAfter);

// Now try inserting
db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

try {
  const result = db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'Test', 'test@example.com', '', '2099-01-05', '09:15', 45, '', crypto.randomBytes(32).toString('hex'), crypto.randomBytes(32).toString('hex'));
  console.log('INSERT OK, id:', result.lastInsertRowid);
} catch (e) {
  console.error('INSERT ERROR:', e.message);
}
