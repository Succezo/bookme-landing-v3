const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const init = require('../patches/public-endpoints');
const Database = require('better-sqlite3');

test('debug regex', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  console.log('source length:', source.length);
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\([\\s\\S]*?\\n\\);'));
    console.log(table + ':', match ? 'YES' : 'NO');
    if (!match) {
      console.log('  source.indexOf:', source.indexOf('CREATE TABLE IF NOT EXISTS ' + table));
      console.log('  source.includes check:', source.includes('CREATE TABLE IF NOT EXISTS ' + table));
    }
    assert.ok(match, table + ' schema');
    db.exec(match[0]);
  }
});
