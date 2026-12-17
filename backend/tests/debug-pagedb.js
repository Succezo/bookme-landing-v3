const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');
const { randomUUID } = require('node:crypto');
const init = require('../patches/public-endpoints');

function extractTable(source, tableName) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const start = text.indexOf('CREATE TABLE IF NOT EXISTS ' + tableName);
  if (start < 0) return null;
  const rest = text.substring(start);
  const closeIdx = rest.indexOf('\n);');
  if (closeIdx < 0) return null;
  return rest.substring(0, closeIdx + 3);
}

test('debug page db', async t => {
  const db = new Database(':memory:');
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  for (const table of ['pages', 'services', 'bookings', 'availability', 'blackouts']) {
    const sql = extractTable(source, table);
    console.log(table + ' sql:', sql ? sql.substring(0, 100) : 'MISSING');
    db.exec(sql);
  }
  // Verify schema
  const cols = db.prepare("PRAGMA table_info('pages')").all();
  console.log('pages columns:', cols);
  console.log('pages count:', db.prepare("SELECT COUNT(*) as c FROM pages").get());
  // Insert and check
  db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1)");
  console.log('after insert:', db.prepare("SELECT * FROM pages").all());
});
