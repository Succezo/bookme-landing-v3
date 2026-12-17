const fs = require('fs');
const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');

function extractTables(source, tableNames) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const tables = {};
  for (const name of tableNames) {
    const marker = 'CREATE TABLE IF NOT EXISTS ' + name + ' (';
    const idx = text.indexOf(marker);
    tables[name] = marker + text.substring(idx + marker.length, text.indexOf('\n);', idx) + 3);
  }
  return tables;
}

const db = new Database(':memory:');
const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
const tables = extractTables(source, ['pages','services','bookings','availability','blackouts']);
Object.values(tables).forEach(sql => db.exec(sql));
const crmSource = fs.readFileSync(path.join(__dirname,'../patches/crm-suite.js'),'utf8');
const crmTable = extractTables(crmSource, ['crm_contacts']);
Object.values(crmTable).forEach(sql => db.exec(sql));

db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

const app = express();
app.use(express.json());

// Load the public endpoints with a fully synchronous mailer
const init = require('../patches/public-endpoints');
init(app, db, (req, res, next) => next(), () => {}, randomUUID, {
  mailer: {
    configured: true,
    send: async (msg) => {
      console.log('MAILER called:', msg.to, msg.subject);
      return { status: 'sent' };
    }
  }
});

const server = app.listen(0, '127.0.0.1');

server.once('listening', async () => {
  const port = server.address().port;
  console.log('Server listening on', port);

  const r = await fetch('http://127.0.0.1:' + port + '/api/pages/p/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service_id: 's', date: '2099-01-05', time_slot: '09:15', visitor_name: 'Test', visitor_email: 'test@example.com' })
  });
  console.log('Status:', r.status);
  const body = await r.text();
  console.log('Body:', body);

  // Also test slots endpoint
  const r2 = await fetch('http://127.0.0.1:' + port + '/api/public/my-page/slots?serviceId=s&date=2099-01-05');
  console.log('Slots status:', r2.status);
  console.log('Slots body:', await r2.text());

  server.close();
  db.close();
});
