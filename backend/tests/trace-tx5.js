const Database = require('better-sqlite3');

// The error "cannot rollback - no transaction is active" happens when there's an error inside
// a transaction that's something else than a SQLite error. Let's check...

const db = new Database(':memory:');
db.exec(`CREATE TABLE foo (a INTEGER)`);

// Reduced test mimicking the actual code structure
const tx = db.transaction(() => {
  // Validate - throw a non-sqlite error
  throw Object.assign(new Error('validation'), { status: 400 });
});

try {
  tx();
} catch (e) {
  console.log('test 1:', e.message, e.status);
}

// Test 2: an actual SQL error mid-transaction
const tx2 = db.transaction(() => {
  db.prepare("INSERT INTO foo (a) VALUES (?)").run(1);
  db.prepare("INSERT INTO bar (a) VALUES (?)").run(1);  // table doesn't exist!
});

try {
  tx2();
} catch (e) {
  console.log('test 2:', e.message, e.code);
}

console.log('rows in foo:', db.prepare('SELECT * FROM foo').all());
