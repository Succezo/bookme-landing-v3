const { Pool } = require('pg');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

function createDatabase(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL is required for PostgreSQL');
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000, statement_timeout: 15000 });
  pool.on('error', () => console.error('PostgreSQL idle connection failed'));
  return {
    query: (sql, values) => pool.query(sql, values),
    async transaction(work) {
      const client = await pool.connect();
      let releaseError;
      try { await client.query('BEGIN'); const result = await work(client); await client.query('COMMIT'); return result; }
      catch (error) { try { await client.query('ROLLBACK'); } catch (rollbackError) { releaseError = rollbackError; } throw error; }
      finally { client.release(releaseError); }
    },
    close: () => pool.end(),
  };
}

async function migrate(database) {
  return database.transaction(async client => {
    await client.query("SELECT pg_advisory_xact_lock(812903714)");
    await client.query('CREATE TABLE IF NOT EXISTS public.bookme_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
    const directory = path.join(__dirname, 'migrations');
    for (const name of (await fs.readdir(directory)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
      const sql = await fs.readFile(path.join(directory, name), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query('SELECT checksum FROM public.bookme_migrations WHERE name=$1', [name]);
      if (existing.rows.length) {
        if (existing.rows[0].checksum !== checksum) throw new Error('Applied migration has changed: ' + name);
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO public.bookme_migrations(name,checksum) VALUES($1,$2)', [name,checksum]);
    }
  });
}
module.exports = { createDatabase, migrate };
