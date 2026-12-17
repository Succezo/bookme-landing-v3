const Database = require('better-sqlite3');
const db = new Database(':memory:');
const sql = `
CREATE TABLE IF NOT EXISTS pages (
  id            TEXT PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  title         TEXT DEFAULT 'Welcome',
  domain        TEXT,
  is_published  INTEGER DEFAULT 0,
  settings      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);
`;
db.exec(sql);
db.exec("INSERT INTO pages (id,slug,title,is_published) VALUES ('p','my-page','Business',1),('other','other','Other',1),('draft','draft','Draft',0)");
console.log('rows:', db.prepare('SELECT * FROM pages').all());
