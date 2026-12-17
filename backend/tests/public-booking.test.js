const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const init = require('../patches/public-endpoints');

function extractTable(source, tableName) {
  const buf = Buffer.isBuffer(source) ? source : Buffer.from(source);
  const text = buf.toString('utf8');
  const start = text.indexOf('CREATE TABLE IF NOT EXISTS ' + tableName);
  if (start < 0) return null;
  // Find matching ');' closing the table definition. Some table bodies
  // contain 'datetime(''now'')' and may include semicolons inside strings,
  // so search for "\n);" or ')' followed by newline/closing.
  const rest = text.substring(start);
  const closeIdx = rest.indexOf('\n);');
  if (closeIdx < 0) return null;
  return rest.substring(0, closeIdx + 3);
}

test('public and legacy booking lifecycle uses real core schema and enforces availability', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const sql = extractTable(source, table);
    assert.ok(sql, table + ' schema');
    db.exec(sql);
  }
  const crmSource = fs.readFileSync(path.join(__dirname, '../patches/crm-suite.js'), 'utf8');
  db.exec(extractTable(crmSource, 'crm_contacts'));
  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1),('other','other','Other',1),('draft','draft','Draft',0)");
  db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45),('foreign','other','Foreign',30)");
  const date = '2099-01-05';
  db.prepare('INSERT INTO availability VALUES (?,?,?,?,?)').run('a','p',new Date(date + 'T00:00:00').getDay(),'09:15','11:00');
  let delivery = async()=>({status:'not_configured'});
  const app=express(); app.use(express.json()); init(app,db,(req,res,next)=>next(),()=>{},randomUUID,{mailer:{configured:false,send:message=>delivery(message)}});
  const server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();db.close();});
  const url='http://127.0.0.1:'+server.address().port;
  async function request(route, body) {const res=await fetch(url+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}); return {status:res.status,data:await res.json()};}
  assert.equal((await request('/api/public/my-page')).status,200);
  assert.equal((await request('/api/public/draft')).status,404);
  let result=await request('/api/public/my-page/slots?serviceId=s&date='+date);
  assert.deepEqual(result.data.slots,['09:15','10:00']);
  const body={service_id:'s',date,time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'};
  assert.equal((await request('/api/public/p/book',{...body,service_id:'foreign'})).status,404);
  assert.equal((await request('/api/public/p/book',{...body,visitor_email:'invalid'})).status,400);
  assert.equal((await request('/api/public/p/book',{...body,time_slot:'08:00'})).status,409);
  result=await request('/api/pages/p/bookings',body); assert.equal(result.status,200);
  const booking=result.data.booking; const manageToken=booking.manage_url.split('/').pop(); assert.match(manageToken,/^[a-f0-9]{64}$/); assert.equal(result.data.id,booking.id); assert.equal(booking.duration_min,45);
  assert.equal(result.data.email_status, 'not_configured');
  assert.equal(db.prepare('SELECT full_name FROM crm_contacts WHERE email=?').get(body.visitor_email).full_name, 'Test');
  assert.equal((await request('/api/public/p/book',body)).status,409);
  assert.equal((await request('/api/public/booking/'+manageToken)).data.booking.service_name,'Consultation');
  result=await request('/api/public/booking/'+manageToken+'/reschedule',{date,time_slot:'08:00'}); assert.equal(result.status,409);
  assert.equal(db.prepare('SELECT time_slot FROM bookings WHERE id=?').get(booking.id).time_slot,'09:15');
  result=await request('/api/public/booking/'+manageToken+'/reschedule',{date,time_slot:'10:00'}); assert.equal(result.data.booking.status,'confirmed');
  assert.equal(result.data.booking.time_slot,'10:00');
  db.prepare('UPDATE bookings SET time_slot=?, duration_min=? WHERE id=?').run('09:30',60,booking.id);
  assert.deepEqual((await request('/api/public/p/slots?serviceId=s&date='+date)).data.slots,[]);
  assert.equal((await request('/api/public/booking/'+manageToken+'/cancel',{})).status,200);
  assert.deepEqual((await request('/api/pages/p/bookings/availability?service_id=s&date='+date)).data.available.map(s=>s.time),['09:15','10:00']);
});
