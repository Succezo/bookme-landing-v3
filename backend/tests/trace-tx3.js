const Database = require('better-sqlite3');
const db = new Database(':memory:');
db.exec(`CREATE TABLE bookings (id TEXT PRIMARY KEY, name TEXT)`);

// Test: transaction with missing column gives "cannot rollback"
const tx = db.transaction(() => {
  try {
    db.prepare('INSERT INTO bookings (id, name, missing_col) VALUES (?,?,?)').run('1', 'test', 'x');
  } catch (e) {
    console.log('inner error:', e.message);
    throw e;
  }
});
try { tx(); } catch(e) { console.log('outer:', e.message); }
