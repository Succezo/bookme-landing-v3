const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const init = require('../patches/public-endpoints');

function extractTable(source, tableName) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const start = text.indexOf('CREATE TABLE IF NOT EXISTS ' + tableName);
  if (start < 0) return null;
  const rest = text.substring(start);
  const closeIdx = rest.indexOf('\n);');
  if (closeIdx < 0) return null;
  return rest.substring(0, closeIdx + 3);
}

test('debug 500v2', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const sql = extractTable(source, table);
    db.exec(sql);
  }
  const crmSource = fs.readFileSync(path.join(__dirname, '../patches/crm-suite.js'), 'utf8');
  db.exec(extractTable(crmSource, 'crm_contacts'));
  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1),('other','other','Other',1),('draft','draft','Draft',0)");
  db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45),('foreign','other','Foreign',30)");
  const date = '2099-01-05';
  db.prepare('INSERT INTO availability VALUES (?,?,?,?,?)').run('a','p',new Date(date+'T00:00:00').getDay(),'09:15','11:00');
  let delivery = async()=>({status:'not_configured'});
  const app=express(); app.use(express.json()); init(app,db,(req,res,next)=>next(),()=>{},randomUUID,{mailer:{configured:false,send:message=>delivery(message)}});
  const server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();db.close();});
  const url='http://127.0.0.1:'+server.address().port;
  async function request(route, body) {
    const res = await fetch(url+route, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
    return {status:res.status, data: await res.json()};
  }
  // First check what serviceFor does with 'foreign' on page 'p'
  const pageRow = db.prepare("SELECT id FROM pages WHERE slug = ?").get('p');
  console.log('page p id:', pageRow?.id);
  const svc = db.prepare("SELECT * FROM services WHERE id = ? AND page_id = ?").get('foreign', pageRow?.id);
  console.log('service foreign on page p:', svc ? 'FOUND' : 'NOT FOUND');
  // Now call the endpoint
  const result = await request('/api/public/p/book', {service_id:'foreign',date,time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'});
  console.log('result:', JSON.stringify(result));
});
