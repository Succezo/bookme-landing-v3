const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');

test('visitor analytics records events without overwriting legacy analytics or hanging page requests', async t => {
  const db = new Database(':memory:');
  db.exec(`CREATE TABLE pages(id TEXT PRIMARY KEY,slug TEXT,is_published INTEGER); INSERT INTO pages VALUES('p','business',1);
    CREATE TABLE analytics_events(id TEXT PRIMARY KEY, category TEXT);
    CREATE TABLE lead_scores(id TEXT PRIMARY KEY, lead_id TEXT);`);
  const app = express(); app.use(express.json());
  require('../patches/analytics-dashboard').create({app,db,uuidv4:randomUUID,auth:(req,res,next)=>next()});
  app.get('/:slug',(req,res)=>res.send('Public page'));
  const server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();db.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const page=await fetch(base+'/business',{signal:AbortSignal.timeout(3000)});
  assert.equal(await page.text(),'Public page');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM page_views').get().n,1);
  const event=await fetch(base+'/api/analytics/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page_id:'p',event_type:'scroll',event_data:{percent:50}})});
  assert.equal(event.status,200,await event.text());
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM visitor_analytics_events').get().n,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM analytics_events').get().n,0);
});
