const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function extractTables(source, tableNames) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const tables = {};
  for (const name of tableNames) {
    const marker = 'CREATE TABLE IF NOT EXISTS ' + name + ' (';
    const idx = text.indexOf(marker);
    if (idx >= 0) {
      const endMarker = '\n);';
      const endIdx = text.indexOf(endMarker, idx);
      tables[name] = text.substring(idx, endIdx + 3);
    }
  }
  return tables;
}

const db = new Database(':memory:');
const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
const tables = extractTables(source, ['bookings']);
Object.values(tables).forEach(sql => { console.log(sql.substring(0,200), '...'); db.exec(sql); });

// Simulate what init does: add missing columns
const columns = new Set(db.prepare('PRAGMA table_info(bookings)').all().map(c => c.name));
console.log('Columns before:', [...columns]);
for (const column of ['manage_token', 'cancel_token']) {
    if (!columns.has(column)) {
      db.exec('ALTER TABLE bookings ADD COLUMN ' + column + ' TEXT');
      console.log('Added column:', column);
    }
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS bookings_manage_token ON bookings(manage_token)');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS bookings_cancel_token ON bookings(cancel_token)');

console.log('Columns after:', db.prepare('PRAGMA table_info(bookings)').all().map(c => c.name));

// Now try INSERT
const crypto = require('crypto');
const manageToken = crypto.randomBytes(32).toString('hex');
const cancelToken = crypto.randomBytes(32).toString('hex');
const bookingId = crypto.randomUUID();

try {
  db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(bookingId, 'p', 's', 'Test', 'test@example.com', '', '2099-01-05', '09:15', 45, '', manageToken, cancelToken);
  console.log('INSERT OK');
} catch(e) {
  console.log('INSERT ERROR:', e.message);
}
