const Database = require('better-sqlite3');
const db = new Database(':memory:');
db.exec(`CREATE TABLE bookings (id TEXT PRIMARY KEY, name TEXT)`);

// Test 1: transaction with error - column doesn't exist
const tx = db.transaction(() => {
  db.prepare('INSERT INTO bookings (id, name, missing_col) VALUES (?,?,?)').run('1', 'test', 'x');
});
try { tx(); } catch(e) { console.log('Test1:', e.message); }

// Test 2: transaction works normally
const tx2 = db.transaction(() => {
  db.prepare('INSERT INTO bookings (id, name) VALUES (?,?)').run('2', 'test2');
});
try { tx2(); } catch(e) { console.log('Test2:', e.message); }
console.log('Rows:', db.prepare('SELECT * FROM bookings').all());
