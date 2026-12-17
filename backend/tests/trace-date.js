const Database = require('better-sqlite3');
const db = new Database(':memory:');
db.exec(`CREATE TABLE test (id TEXT, day_of_week INTEGER)`);

function testDate(date) {
  const d = new Date(date + 'T12:00:00Z');
  const dayOfWeek = d.getUTCDay();
  console.log(date, 'day_of_week:', dayOfWeek, '(0=Sun,1=Mon,...6=Sat)');
  db.exec("INSERT INTO test VALUES ('" + date + "', " + dayOfWeek + ")");
}

testDate('2099-01-05');  // Monday
testDate('2099-01-06');  // Tuesday
testDate('2099-01-07');  // Wednesday
console.log('All:', db.prepare('SELECT * FROM test').all());
