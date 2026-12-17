const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

test('check cwd and file', async t => {
  console.log('__dirname:', __dirname);
  console.log('process.cwd():', process.cwd());
  console.log('path.join(__dirname, "..", "server.js"):', path.join(__dirname, '..', 'server.js'));
  console.log('exists:', fs.existsSync(path.join(__dirname, '..', 'server.js')));
  
  const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'));
  console.log('type:', typeof source, 'length:', source.length);
  console.log('is Buffer:', Buffer.isBuffer(source));
  
  const str = source.toString('utf8');
  console.log('string length:', str.length);
  const match = str.match(new RegExp('CREATE TABLE IF NOT EXISTS pages \\([\\s\\S]*?\\n\\);'));
  console.log('pages match:', match ? 'YES' : 'NO');
  
  const match2 = str.match(new RegExp('CREATE TABLE IF NOT EXISTS services \\([\\s\\S]*?\\n\\);'));
  console.log('services match:', match2 ? 'YES' : 'NO');
});
