const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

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

const bookingsSql = extractTable(source, 'bookings');
console.log('Bookings SQL:');
console.log(bookingsSql);

const db = new Database(':memory:');
db.exec(bookingsSql);
const cols = db.prepare("PRAGMA table_info('bookings')").all();
console.log('\nBookings columns:');
cols.forEach(c => console.log('  ', c.name, c.type, c.notnull, c.dflt_value, c.pk));
