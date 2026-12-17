const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

test('trace', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  console.log('typeof source:', typeof source);
  console.log('is string:', typeof source === 'string');
  console.log('is Buffer:', Buffer.isBuffer(source));
  console.log('startsWith:', source.substring(0, 20));
  
  const regex = new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);');
  console.log('regex:', regex);
  console.log('typeof source.match:', typeof source.match);
  
  const match = source.match(regex);
  console.log('match:', match);
});
