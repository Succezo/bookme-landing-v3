const Database = require('better-sqlite3');

const db = new Database(':memory:');
db.exec(`CREATE TABLE foo (a TEXT PRIMARY KEY, b TEXT)`);

// Use manual BEGIN/COMMIT/ROLLBACK
function safeInsert(name) {
  try {
    db.exec('BEGIN');
    const id = 'id-' + Date.now() + '-' + Math.floor(Math.random()*1000);
    db.prepare('INSERT INTO foo (a, b) VALUES (?, ?)').run(id, name);
    db.exec('COMMIT');
    return { id, status: 'ok' };
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (rb) { /* already rolled back */ }
    const throwErr = new Error(err.message || 'Transaction failed');
    throwErr.status = err.status || 500;
    throwErr.original = err;
    throw throwErr;
  }
}

// Test rollback on unique constraint
function safeInsertUnique(name) {
  try {
    db.exec('BEGIN');
    const id = 'fixed-id';
    db.prepare('INSERT INTO foo (a, b) VALUES (?, ?)').run(id, name);
    db.exec('COMMIT');
    return { id, status: 'ok' };
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (rb) { /* already rolled back */ }
    const throwErr = new Error(err.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 'Already booked' : 'Transaction failed');
    throwErr.status = err.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 409 : 500;
    throwErr.code = err.code;
    throw throwErr;
  }
}

console.log('Test 1:', safeInsert('Alice'));
console.log('Test 2 (unique):', (() => { try { return safeInsertUnique('Bob'); } catch(e) { return { error: e.message, status: e.status }; } })());
console.log('Test 3 (dup):', (() => { try { return safeInsertUnique('Bob2'); } catch(e) { return { error: e.message, status: e.status }; } })());
console.log('Total rows:', db.prepare('SELECT COUNT(*) as cnt FROM foo').all());
