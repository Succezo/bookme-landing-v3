const assert = require('node:assert/strict');
const base = process.env.TEST_BASE_URL || 'http://localhost:3101';
async function run() {
  async function request(path, method = 'GET', body, token) {
    const response = await fetch(base + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const text = await response.text(); let data; try { data = JSON.parse(text); } catch { data = text.slice(0, 150); }
    return { status: response.status, data };
  }
  let r = await request('/auth/login', 'POST', {}); assert.equal(r.status, 400);
  r = await request('/auth/login', 'POST', { email: 'flow-test@example.test', password: 'LocalFlowTest!234' }); assert.equal(r.status, 200); const token = r.data.token;
  assert.equal((await request('/auth/me', 'GET', null, token)).data.email, 'flow-test@example.test');
  assert.equal((await request('/pages')).status, 401);
  assert.equal((await request('/not-a-real-endpoint')).status, 404);
  r = await request('/setup/wizard', 'POST', { businessName: 'Flow Test Business' }, token); assert.equal(r.status, 200);
  const slug = 'flow-test-' + Date.now();
  r = await request('/pages', 'POST', {title:'Flow Test Page',slug},token); assert.equal(r.status,200,JSON.stringify(r.data)); const pageId = r.data.id;
  r = await request('/pages/'+pageId, 'GET', null,token); assert.equal(r.status,200); assert.equal(r.data.sections.length,4);
  r = await request('/pages/'+pageId,'PUT',{title:'Flow Test Page',slug,is_published:true,settings:{}},token); assert.equal(r.status,200,JSON.stringify(r.data));
  r = await request('/public/'+slug); assert.equal(r.status,200); assert.equal(r.data.services.length,3);
  for(const path of ['/dashboard/stats','/pages/'+pageId+'/bookings','/crm/contacts','/form-wizards','/staff','/invoices','/crm/notifications']) {
    r=await request(path,'GET',null,token); assert.equal(r.status,200,path+' '+JSON.stringify(r.data)); console.log(path+': '+r.status+(r.status>=400 ? ' '+JSON.stringify(r.data).slice(0,160) : ''));
  }
  r = await request('/crm/contacts','POST',{first_name:'Flow',last_name:'Contact',email:slug+'@example.test'},token);
  assert.equal(r.status,200,JSON.stringify(r.data)); const contactId=r.data.id;
  try {
    r=await request('/crm/contacts/'+contactId,'PUT',{first_name:'Updated',last_name:'Contact',full_name:'Updated Contact',email:slug+'@example.test'},token);
    assert.equal(r.status,200,JSON.stringify(r.data));
    r=await request('/crm/contacts?search='+encodeURIComponent(slug),'GET',null,token);
    assert.equal(r.data.find(c=>c.id===contactId)?.full_name,'Updated Contact');
  } finally { await request('/crm/contacts/'+contactId,'DELETE',null,token); }
  await request('/pages/'+pageId,'DELETE',null,token);
  console.log('PASS: login, auth, setup persistence, API 404, page creation/edit/public lookup');
}
run().catch(error => { console.error(error.message); process.exitCode=1; });

