const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');

// Load source code
const serverSource = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
const publicEndpointsSource = fs.readFileSync(path.join(__dirname, '../patches/public-endpoints.js'), 'utf8');

// Extract tables
function extractTable(source, tableName) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const marker = 'CREATE TABLE IF NOT EXISTS ' + tableName + ' (';
  const idx = text.indexOf(marker);
  assert.ok(idx >= 0, 'table ' + tableName);
  const rest = text.substring(idx);
  const closeIdx = rest.indexOf('\n);');
  assert.ok(closeIdx >= 0, 'table close ' + tableName);
  return marker + rest.substring(marker.length, closeIdx + 3);
}

test('direct booking flow', async t => {
  const db = new Database(':memory:');
  ['pages','services','bookings','availability','blackouts'].forEach(name => {
    db.exec(extractTable(serverSource, name));
  });
  db.exec(extractTable(publicEndpointsSource, 'api_idempotency'));
  db.exec(extractTable(fs.readFileSync(path.join(__dirname,'../patches/crm-suite.js'),'utf8'),'crm_contacts'));

  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
  db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
  db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

  // Simulate the booking flow manually
  const page = db.prepare('SELECT * FROM pages WHERE slug = ?').get('my-page');
  console.log('page found:', !!page);
  
  const service = db.prepare('SELECT * FROM services WHERE id = ? AND page_id = ? AND active = 1').get('s', page.id);
  console.log('service found:', !!service, service);
  
  const date = '2099-01-05';
  const schedules = db.prepare('SELECT * FROM availability WHERE page_id = ? AND day_of_week = ?').all(page.id, new Date(date + 'T00:00:00').getDay());
  console.log('schedules:', schedules);
  
  const bookings = db.prepare("SELECT time_slot, duration_min FROM bookings WHERE page_id = ? AND date = ? AND status != 'cancelled'").all(page.id, date);
  console.log('existing bookings:', bookings);
  
  const timeSlot = '09:15';
  const start = 9*60+15;
  const conflict = bookings.some(b => start < b.time_slot.split(':').map(Number).reduce((a,b)=>a*60+b) + b.duration_min && start + service.duration_min > b.time_slot.split(':').map(Number).reduce((a,b)=>a*60+b));
  console.log('conflict:', conflict);
  
  const manageToken = crypto.randomBytes(32).toString('hex');
  const cancelToken = crypto.randomBytes(32).toString('hex');
  const bookingId = randomUUID();
  
  try {
    db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, manage_token, cancel_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(bookingId, page.id, service.id, 'Test', 'test@example.com', '', date, timeSlot, service.duration_min, '', manageToken, cancelToken);
    console.log('INSERT SUCCESS');
    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    console.log('booked row:', row);
  } catch (e) {
    console.log('INSERT ERROR:', e.message);
  }
});
