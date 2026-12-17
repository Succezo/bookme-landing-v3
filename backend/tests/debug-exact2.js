const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

test('debug exact2', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  console.log('__dirname:', __dirname);
  console.log('file:', path.join(__dirname, '../server.js'));
  console.log('exists:', fs.existsSync(path.join(__dirname, '../server.js')));
  console.log('size:', source.length);

  const testData = source;
  const regexStr = 'CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);';
  console.log('regexStr:', regexStr);
  const re = new RegExp(regexStr);
  const match = testData.match(re);
  console.log('match:', match ? 'YES' : 'NO');
  assert.ok(match, 'pages schema');
});
