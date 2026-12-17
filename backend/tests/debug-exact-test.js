// Exact copy of the first assertion from public-booking.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

test('exact replication of failing test', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \([\s\S]*?\n\);'));
    console.log(table + ' match:', match);
    assert.ok(match, table + ' schema');
    db.exec(match[0]);
  }
});
