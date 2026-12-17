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

test('trace real', async t => {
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
  
  // Monkey-patch init to log everything
  const origInit = init;
  init = function(app, db, ...args) {
    // Run the original to register routes, then override the booking POST handler
    // Actually, let's just add a global error handler to see the real error
    return origInit(app, db, ...args);
  };
  init(app,db,(req,res,next)=>next(),()=>{},randomUUID,{mailer:{configured:false,send:message=>delivery(message)}});
  
  // Add error handler that logs detail
  app.use((err, req, res, next) => {
    console.error('GLOBAL ERROR:', err.message);
    console.error('STACK:', err.stack?.substring(0, 500));
    console.error('ORIGINAL:', err.original?.message, err.original?.stack?.substring(0, 300));
    res.status(500).json({error: err.message});
  });
  
  const server=app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
  t.after(()=>{server.close();db.close();});
  const url='http://127.0.0.1:'+server.address().port;

  const r = await fetch(url+'/api/pages/p/bookings', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:'s',date:'2099-01-05',time_slot:'09:15',visitor_name:'Test',visitor_email:'test@example.com'})});
  console.log('final status:', r.status);
});
