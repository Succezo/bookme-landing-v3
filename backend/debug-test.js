const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

test('debug', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
  console.log('source length:', source.length);
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\([\\s\\S]*?\\n\\);'));
    assert.ok(match, table + ' schema');
  }
});
