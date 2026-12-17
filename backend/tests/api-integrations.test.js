const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const patch = require('../patches/api-integrations');

test('integration configuration initializes alongside incompatible module tables and persists CRUD', async t => {
  const db = new Database(':memory:');
  const legacy = ['ai_conversations','wa_flows','api_keys','payment_gateways','payment_transactions','shipments'];
  for (const name of legacy) db.exec(`CREATE TABLE ${name} (id INTEGER PRIMARY KEY, legacy_value TEXT); INSERT INTO ${name} VALUES (1,'preserve');`);
  db.exec(patch.schema);
  patch.seed(db);
  patch.seed(db);
  assert.equal(db.prepare('SELECT count(*) AS n FROM shipment_carriers').get().n,8);
  assert.equal(db.prepare('SELECT count(*) AS n FROM sms_gateways').get().n,5);
  const app = express(); app.use(express.json());
  const auth = (req,res,next) => req.headers.authorization === 'test' ? next() : res.status(401).json({error:'Unauthorized'});
  patch.init(app,db,randomUUID,auth,()=>{});
  const server = app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();db.close();});
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(route,method='GET',body,authorized=true) {
    const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json',...(authorized?{Authorization:'test'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    return {status:response.status,body:await response.json()};
  }
  assert.equal((await request('/api/integrations/settings','GET',undefined,false)).status,401);
  assert.equal((await request('/api/shipments/carriers')).body.carriers.length,8);
  assert.equal((await request('/api/ai/conversations')).status,200);
  const configurations = [
    ['/api/ai/services','services',{name:'Test AI',provider:'openai',enabled:true}],
    ['/api/integrations/email/providers','providers',{name:'Test Email',provider:'sendgrid',active:true}],
    ['/api/integrations/wa-business/flows','flows',{name:'Test Flow',account_id:'local-test-account',active:false}],
  ];
  for (const [route,key,body] of configurations) {
    const created=await request(route,'POST',body); assert.equal(created.status,201,JSON.stringify(created));
    const id=created.body.id;
    assert.equal((await request(route,'GET')).body[key].find(row=>row.id===id).name,body.name);
    assert.equal((await request(route+'/'+id,'PUT',{name:'Edited'})).status,200);
    const edited=(await request(route)).body[key].find(row=>row.id===id);
    assert.equal(edited.name,'Edited');
    if (key==='services') assert.equal(edited.enabled,1,'partial edit preserves enabled');
    if (key==='flows') assert.equal(edited.active,0,'disabled flow remains disabled');
    assert.equal((await request(route+'/'+id,'DELETE')).status,200);
    assert.equal((await request(route)).body[key].some(row=>row.id===id),false);
  }
  const key=await request('/api/integrations/api-keys','POST',{name:'Local key',scopes:['read']});
  assert.equal(key.status,201);
  assert.ok(key.body.key.startsWith('bkm_'));
  const listed=(await request('/api/integrations/api-keys')).body.keys[0];
  assert.equal(listed.key,undefined); assert.equal(listed.key_hash,undefined);
  await request('/api/integrations/api-keys/'+key.body.id,'DELETE');
  assert.ok((await request('/api/integrations/api-keys')).body.keys[0].revoked_at);
  await request('/api/integrations/settings','PUT',{default_ai_service:'test-service'});
  assert.equal((await request('/api/integrations/settings')).body.settings.default_ai_service,'test-service');
  for(const name of legacy) assert.deepEqual(db.prepare(`SELECT * FROM ${name}`).all(),[{id:1,legacy_value:'preserve'}]);
});
