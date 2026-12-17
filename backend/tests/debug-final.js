const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const init = require('../patches/public-endpoints');
const express = require('express');
const { randomUUID } = require('node:crypto');

test('debug - exact copy from public-booking.test.js', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  console.log('source length:', source.length);
  console.log('test dirname:', __dirname);
  console.log('test expects:', path.join(__dirname, '../server.js'));
  console.log('file exists:', fs.existsSync(path.join(__dirname, '../server.js')));

  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \([\s\S]*?\n\);'));
    console.log(table + ' match:', match ? 'YES' : 'NO');
    if (!match) {
      // Try alternate patterns
      const idx = source.indexOf('CREATE TABLE IF NOT EXISTS ' + table);
      console.log('  idx:', idx);
      console.log('  context:', source.substring(idx, idx+200).replace(/\n/g, '\\n'));
    }
    assert.ok(match, table + ' schema');
    if (match) db.exec(match[0]);
  }

  // Init routes  
  let delivery = async()=>({status:'not_configured'});
  const app = express();
  app.use(express.json());
  init(app, db, (req, res, next) => next(), () => {}, randomUUID, { mailer: { configured: false, send: message => delivery(message) }});
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => { server.close(); db.close(); });

  const url = 'http://127.0.0.1:' + server.address().port;
  async function request(route, body) {
    const res = await fetch(url + route, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    } : {});
    return { status: res.status, data: await res.json() };
  }

  const body = { service_id: 's', date: '2099-01-05', time_slot: '09:15', visitor_name: 'Test', visitor_email: 'test@example.com' };
  const result = await request('/api/pages/p/bookings', body);
  console.log('result:', JSON.stringify(result));
  assert.equal(result.status, 200);
  assert.equal(result.data.email_status, 'not_configured');
});
