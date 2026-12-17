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

test('debug booking both', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  const tables = extractTables(source, ['pages','services','bookings','availability','blackouts']);
  Object.values(tables).forEach(sql => db.exec(sql));
  db.exec(extractTables(fs.readFileSync(path.join(__dirname,'../patches/crm-suite.js'),'utf8'),['crm_contacts'])['crm_contacts']);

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

  const pageRow = db.prepare("SELECT id FROM pages WHERE slug = ?").get('p');
  const svc = db.prepare("SELECT * FROM services WHERE id = ? AND page_id = ?").get('foreign', pageRow?.id);
  console.log('foreign service:', svc);
  
  const r1 = await request('/api/pages/p/bookings',{service_id:'foreign',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'});
  console.log('foreign result:', JSON.stringify(r1));
  
  const r2 = await request('/api/public/p/book',{service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'});
  console.log('valid after foreign:', JSON.stringify(r2));
  
  const r3 = await request('/api/public/p/book',{service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'});
  console.log('duplicate:', JSON.stringify(r3));
});
