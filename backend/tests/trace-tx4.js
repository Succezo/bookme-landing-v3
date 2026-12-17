const Database = require('better-sqlite3');

// Test what happens with a function reference inside a transaction
const db = new Database(':memory:');
db.exec(`CREATE TABLE foo (a INTEGER, b INTEGER)`);

const tx = db.transaction((rows) => {
  for (const r of rows) {
    db.prepare('INSERT INTO foo (a, b) VALUES (?, ?)').run(r.a, r.b);
    if (r.throw) throw new Error('thrown inside loop iteration ' + r.a);
  }
});

try {
  tx.immediate([
    { a: 1, b: 2 },
    { a: 3, b: 4, throw: true },
  ]);
} catch (e) {
  console.log('Test 1 (immediate):', e.message);
}

// Now do the same with a regular call
try {
  db.transaction((rows) => {
    for (const r of rows) {
      db.prepare('INSERT INTO foo (a, b) VALUES (?, ?)').run(r.a, r.b);
      if (r.throw) throw new Error('thrown inside loop iteration ' + r.a);
    }
  })([
    { a: 1, b: 2 },
    { a: 3, b: 4, throw: true },
  ]);
  console.log('Test 2: no error');
} catch (e) {
  console.log('Test 2:', e.message);
}
