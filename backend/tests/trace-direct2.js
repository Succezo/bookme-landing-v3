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

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const publicSource = fs.readFileSync(path.join(__dirname, '..', 'patches', 'public-endpoints.js'), 'utf8');
const crmSource = fs.readFileSync(path.join(__dirname, '..', 'patches', 'crm-suite.js'), 'utf8');

const db = new Database(':memory:');
['pages','services','bookings','availability','blackouts'].forEach(t => {
  const sql = extractTable(serverSource, t);
  if (sql) db.exec(sql);
});
const ipKey = extractTable(publicSource, 'api_idempotency');
if (ipKey) db.exec(ipKey);
const crmTable = extractTable(crmSource, 'crm_contacts');
if (crmTable) db.exec(crmTable);

db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

// Insert with explicit columns
const bookingsColumns = db.prepare("PRAGMA table_info('bookings')").all().map(c => c.name);
console.log('bookings columns:', bookingsColumns);

// Now try insert with all values
try {
  const manageToken = crypto.randomBytes(32).toString('hex');
  const cancelToken = crypto.randomBytes(32).toString('hex');
  const result = db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'Test', 'test@example.com', '', '2099-01-05', '09:15', 45, '', manageToken, cancelToken);
  console.log('insert ok, last:', result.lastInsertRowid);
  console.log('bookings:', db.prepare("SELECT id, visitor_name FROM bookings").all());
} catch (e) {
  console.error('insert error:', e.message);
}
