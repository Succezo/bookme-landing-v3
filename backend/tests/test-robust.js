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
    assert.ok(idx >= 0, 'table ' + name + ' marker exists');
    tables[name] = marker + text.substring(idx + marker.length, text.indexOf('\n);', idx) + 3);
  }
  return tables;
}

test('public booking lifecycle', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  const tables = extractTables(source, ['pages','services','bookings','availability','blackouts']);
  Object.values(tables).forEach(sql => db.exec(sql));
  db.exec(extractTables(fs.readFileSync(path.join(__dirname,'../patches/crm-suite.js'),'utf8'),['crm_contacts'])['crm_contacts']);

  // Pre-insert admin for init
  db.exec("INSERT OR IGNORE INTO admins (id,email,password) VALUES ('a','a@a.com','x')");
  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1),('other','other','Other',1),('draft','draft','Draft',0)");
  db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45),('foreign','other','Foreign',30)");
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

  assert.equal((await request('/api/public/my-page')).status,200);
  assert.equal((await request('/api/public/draft')).status,404);
  let slots = (await request('/api/public/my-page/slots?serviceId=s&date=2099-01-05')).data.slots;
  assert.deepEqual(slots,['09:15','10:00']);

  assert.equal((await request('/api/public/p/book',{service_id:'foreign',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'})).status,404);

  assert.equal((await request('/api/public/p/book',{service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'bad'})).status,400);

  assert.equal((await request('/api/public/p/book',{service_id:'s',date:'2099-01-05',time_slot:'08:00',visitor_name:'Test',visitor_email:'test@example.com'})).status,409);

  let result = await request('/api/pages/p/bookings',{service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'});
  assert.equal(result.status,200);
  const booking = result.data.booking;
  assert.ok(result.data.id === booking.id);
  assert.equal(result.data.email_status, 'not_configured');
  assert.deepEqual((await request('/api/public/p/book',{service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'})).status,409);
  result = await request('/api/public/booking/'+booking.manage_token);
  assert.equal(result.data.booking.service_name,'Consultation');

  result = await request('/api/public/booking/'+booking.manage_token+'/reschedule',{date:'2099-01-05',time_slot:'08:00'});
  assert.equal(result.status,409);

  result = await request('/api/public/booking/'+booking.manage_token+'/reschedule',{date:'2099-01-05',time_slot:'10:00'});
  assert.equal(result.status,200);
  assert.equal(result.data.booking.time_slot,'10:00');

  db.prepare('UPDATE bookings SET time_slot=?, duration_min=? WHERE id=?').run('09:30',60,booking.id);
  assert.deepEqual((await request('/api/public/my-page/slots?serviceId=s&date=2099-01-05')).data.slots,[]);

  result = await request('/api/public/booking/'+booking.manage_token+'/cancel',{});
  assert.equal(result.status,200);
});
