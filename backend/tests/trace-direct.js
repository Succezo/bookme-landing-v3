// Run the booking handler directly (not through HTTP)
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const crypto = require('crypto');

const { randomUUID } = require('node:crypto');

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

// Read both files, get the tables and exec them
const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const publicSource = fs.readFileSync(path.join(__dirname, '..', 'patches', 'public-endpoints.js'), 'utf8');
const crmSource = fs.readFileSync(path.join(__dirname, '..', 'patches', 'crm-suite.js'), 'utf8');

const db = new Database(':memory:');
['pages','services','bookings','availability','blackouts'].forEach(t => db.exec(extractTable(serverSource, t)));
db.exec(extractTable(publicSource, 'api_idempotency'));
db.exec(extractTable(crmSource, 'crm_contacts'));

db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

// Test managing token uniqueness behavior
const result = db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'Test', 'test@example.com', '', '2099-01-05', '09:15', 45, '', crypto.randomBytes(32).toString('hex'), crypto.randomBytes(32).toString('hex'));
console.log('insert result:', result);

// Now try with same manage_token to test the unique index
try {
  db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'Test2', 'test2@example.com', '', '2099-01-05', '10:00', 45, '', 'duplicatetoken', crypto.randomBytes(32).toString('hex'));
  console.log('second insert with unique manage_token succeeded');
  // Now try with same manage_token to test
  try {
    db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'Test3', 'test3@example.com', '', '2099-01-05', '10:30', 45, '', 'duplicatetoken', crypto.randomBytes(32).toString('hex'));
    console.log('UNEXPECTED: duplicate insert succeeded');
  } catch (e) {
    console.log('EXPECTED: duplicate rejected:', e.message);
  }
} catch (e) {
  console.log('UNEXPECTED: unique insert failed:', e.message);
}
