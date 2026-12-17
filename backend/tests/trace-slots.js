const express = require("express"); const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const init = require('../patches/public-endpoints');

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

function minutes(time) {
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [h, m] = time.split(':').map(Number); return h * 60 + m;
}

test('trace slots', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  const tables = extractTables(source, ['pages','services','bookings','availability','blackouts']);
  Object.values(tables).forEach(sql => db.exec(sql));
  db.exec(extractTables(fs.readFileSync(path.join(__dirname,'../patches/crm-suite.js'),'utf8'),['crm_contacts'])['crm_contacts']);

  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
  db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
  db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

  let delivery = async()=>({status:'not_configured'});
  const app=express(); app.use(express.json());
  init(app,db,(req,res,next)=>next(),()=>{},randomUUID,{mailer:{configured:false,send:message=>delivery(message)}});
  const server=app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
  t.after(()=>{server.close();db.close();});
  const url='http://127.0.0.1:'+server.address().port;
  async function request(route, body) {
    const res = await fetch(url+route, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
    return {status:res.status, data: await res.json()};
  }

  // Check what day of week 2099-01-05 is
  const d = new Date('2099-01-05T00:00:00');
  console.log('2099-01-05 day of week:', d.getDay(), '0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat');
  
  // Check slots
  const slotsResult = await request('/api/public/my-page/slots?serviceId=s&date=2099-01-05');
  console.log('slots result:', JSON.stringify(slotsResult));
  
  // Check availability in DB
  const avail = db.prepare('SELECT * FROM availability WHERE page_id = ?').all('p');
  console.log('availability rows:', avail);
});
