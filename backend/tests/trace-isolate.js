const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function extractTables(source, tableNames) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const tables = {};
  for (const name of tableNames) {
    const marker = 'CREATE TABLE IF NOT EXISTS ' + name + ' (';
    const idx = text.indexOf(marker);
    if (idx >= 0) {
      const endMarker = '\n);';
      const endIdx = text.indexOf(endMarker, idx);
      tables[name] = text.substring(idx, endIdx + 3);
    }
  }
  return tables;
}

const db = new Database(':memory:');
const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
const tables = extractTables(source, ['pages','services','bookings','availability','blackouts']);
for (const name of Object.keys(tables)) {
  console.log('table:', name, '— created:', db.exec(tables[name]) === undefined ? 'yes' : 'no');
}

db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
db.exec("INSERT INTO services (id,page_id,name,duration_min) VALUES ('s','p','Consultation',45)");
db.exec("INSERT INTO availability VALUES ('a','p',1,'09:15','11:00')");

function minutes(time) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(time || ''));
  return m ? (+m[1]) * 60 + +m[2] : NaN;
}

function slotsFor(pageId, service, date, excludeId) {
  const slots = db.prepare('SELECT start_time, end_time FROM availability WHERE page_id = ? AND day_of_week = ?').get(pageId, 1);
  console.log('Found slot:', slots);

  const startMin = minutes(slots.start_time);
  const endMin = minutes(slots.end_time);
  const dur = service.duration_min;
  console.log('start:', startMin, 'end:', endMin, 'dur:', dur);

  const out = [];
  for (let t = startMin; t + dur <= endMin; t += 30) {
    const hh = Math.floor(t/60).toString().padStart(2, '0');
    const mm = (t % 60).toString().padStart(2, '0');
    out.push(hh + ':' + mm);
  }
  console.log('Computed slots:', out);
  const bookings = db.prepare("SELECT time_slot, duration_min FROM bookings WHERE page_id = ? AND date = ? AND id != ? AND status = 'confirmed'").all(pageId, date, excludeId || '');
  console.log('Existing bookings:', bookings);
  const isAvail = out.filter(t => {
    const tMin = minutes(t);
    return !bookings.some(b => {
      const bStart = minutes(b.time_slot);
      const bEnd = bStart + (b.duration_min || 30);
      return tMin < bEnd && tMin + dur > bStart;
    });
  });
  console.log('Final available:', isAvail);
  return isAvail;
}

slotsFor('p', {id:'s', duration_min:45}, '2099-01-05');
