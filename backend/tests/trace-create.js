const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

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

// Check the bookings CREATE TABLE in server.js
const marker = 'CREATE TABLE IF NOT EXISTS bookings';
const idx = serverSource.indexOf(marker);
if (idx >= 0) {
  const snippet = serverSource.substring(idx, idx + 600);
  console.log('Bookings SQL from server.js:');
  console.log(snippet);
}

const publicTable = extractTable(publicSource, 'api_idempotency');
console.log('\napi_idempotency SQL from public-endpoints:');
console.log(publicTable);

const db = new Database(':memory:');
const bookingsSql = extractTable(serverSource, 'bookings');
console.log('\nExtracted bookings SQL:');
console.log(bookingsSql);
