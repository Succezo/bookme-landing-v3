const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const express = require('express');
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

test('trace exception', async t => {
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
  
  // Patch the handle function to catch the error details
  init(app,db,(req,res,next)=>next(),()=>{},randomUUID,{mailer:{configured:false,send:message=>delivery(message)}});
  
  const server=app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
  t.after(()=>{server.close();db.close();});
  const url='http://127.0.0.1:'+server.address().port;

  const r = await fetch(url+'/api/pages/p/bookings', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'})});
  console.log('status:', r.status);
  const body = await r.json();
  console.log('body:', JSON.stringify(body));
  
  // Check token columns
  const cols = db.prepare("PRAGMA table_info('bookings')").all().map(c => c.name);
  console.log('bookings columns:', cols);
  console.log('has manage_token:', cols.includes('manage_token'));
  console.log('has cancel_token:', cols.includes('cancel_token'));
  
  // Try direct insert with manage_token
  try {
    db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), 'p', 's', 'T', 't@t.com', '', '2099-01-05', '09:15', 45, '', 't1', 't2');
    console.log('direct insert ok');
  } catch(e) {
    console.log('direct insert error:', e.message);
  }
});
