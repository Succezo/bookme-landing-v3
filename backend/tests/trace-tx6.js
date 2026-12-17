const Database = require('better-sqlite3');

const db = new Database(':memory:');
db.exec(`CREATE TABLE foo (a INTEGER)`);

// Test: rollback from inside tx when a sub-sql error occurs - should NOT leave row
const tx = db.transaction(() => {
  db.prepare('INSERT INTO foo (a) VALUES (?)').run(1);
  // Sub-SQL error mid-tx
  try {
    db.prepare('INSERT INTO nonexistent (a) VALUES (?)').run(1);
  } catch (e) {
    console.log('Inner catch:', e.message, e.code);
    // Rollback manually and rethrow
    try {
      db.exec('ROLLBACK');
    } catch (e2) {
      console.log('Manual rollback:', e2.message);
    }
    throw e;
  }
});

try {
  tx();
} catch (e) {
  console.log('Outer catch:', e.message);
}
console.log('Rows after:', db.prepare('SELECT * FROM foo').all());
