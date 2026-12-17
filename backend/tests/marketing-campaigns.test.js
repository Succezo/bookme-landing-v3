const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const marketing = require('../patches/sales-marketing');

test('marketing campaign CRUD coexists with legacy campaign and form schemas', async t => {
  const db = new Database(':memory:');
  db.exec(`CREATE TABLE campaigns (id TEXT PRIMARY KEY, name TEXT, body TEXT);
    INSERT INTO campaigns VALUES ('legacy','Original campaign','Existing content');
    CREATE TABLE lead_scores (id TEXT PRIMARY KEY, lead_id TEXT);
    CREATE TABLE form_submissions (id TEXT PRIMARY KEY, wizard_id TEXT);
    CREATE TABLE email_templates (id TEXT PRIMARY KEY, body TEXT);
    CREATE TABLE sms_templates (id TEXT PRIMARY KEY, body TEXT);`);
  marketing.schema(null, db, randomUUID);
  const app = express(); app.use(express.json());
  const auth = (req, res, next) => { if (req.headers.authorization !== 'Bearer test') return res.sendStatus(401); req.user = { id: 'admin' }; next(); };
  marketing.init(app, db, randomUUID, auth, () => {}, async () => ({ status: 'not_configured' }), async () => {}, () => {});
  const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  t.after(() => { server.close(); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(path, method = 'GET', body) {
    const response = await fetch(base + '/api/marketing/campaigns' + path, { method, headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json(); assert.equal(response.status, 200, JSON.stringify(data)); return data;
  }
  assert.equal((await fetch(base + '/api/marketing/campaigns')).status, 401);
  const created = await request('', 'POST', { name: 'Regression campaign', subject: 'Subject', content: 'Body' });
  const id = created.data.id; assert.ok(id);
  assert.equal((await request('/' + id)).data.name, 'Regression campaign');
  await request('/' + id, 'PUT', { name: 'Updated campaign', subject: 'Updated', content: 'New body' });
  assert.equal((await request('/' + id)).data.name, 'Updated campaign');
  await request('/' + id, 'DELETE');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sales_marketing_campaigns').get().n, 0);
  assert.equal(db.prepare('SELECT body FROM campaigns WHERE id=?').get('legacy').body, 'Existing content');
});
