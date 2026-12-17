const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

test('EXACT copy', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  console.log('Source type:', typeof source);
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\([\\s\\S]*?\\n\\);'));
    console.log(table + ':', match ? 'YES' : 'NO');
    assert.ok(match, table + ' schema');
    db.exec(match[0]);
  }
});
