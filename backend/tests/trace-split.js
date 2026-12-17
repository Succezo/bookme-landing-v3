const Database = require('better-sqlite3');

const db = new Database(':memory:');
db.exec(`CREATE TABLE foo (a TEXT PRIMARY KEY, b TEXT)`);

// Pattern: validate outside, write inside transaction (atomic only the write)
function doBookingAtomic(pageId, serviceId, visitorName, visitorEmail, date, timeSlot) {
  // Phase 1: VALIDATION (no transaction)
  if (!visitorName || !visitorEmail) {
    throw Object.assign(new Error('A name and valid email are required'), { status: 400 });
  }
  // Simulate slot check
  const slotCheck = db.prepare('SELECT 1 FROM availability WHERE page_id = ?').get(pageId);
  if (!slotCheck) throw Object.assign(new Error('No availability'), { status: 404 });

  // Phase 2: ATOMIC WRITE
  const bookingId = 'bk-' + Date.now();
  try {
    db.exec('BEGIN');
    db.prepare('INSERT INTO foo (a, b) VALUES (?, ?)').run(bookingId, visitorEmail);
    db.exec('COMMIT');
    return { id: bookingId, visitor_email: visitorEmail };
  } catch (writeErr) {
    try { db.exec('ROLLBACK'); } catch (rbErr) { /* already rolled back */ }
    throw writeErr;
  }
}

// Test 1: success
try {
  const r1 = doBookingAtomic('p1', 's1', 'Test', 'test@example.com', '2099-01-05', '09:15');
  console.log('Test1 OK:', r1);
} catch(e) { console.log('Test1 ERR:', e.message, e.status); }

// Test 2: validation error
try {
  doBookingAtomic('p1', 's1', '', 'test@example.com', '2099-01-05', '09:15');
} catch(e) { console.log('Test2 ERR:', e.message, e.status); }

// Test 3: rollback on error
try {
  doBookingAtomic('p_noavail', 's1', 'Test', 'test@example.com', '2099-01-05', '09:15');
} catch(e) { console.log('Test3 ERR:', e.message, e.status); }

console.log('Total rows:', db.prepare('SELECT COUNT(*) as cnt FROM foo').all());
