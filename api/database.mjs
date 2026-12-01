import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export function postgres(url) {
  const pool = new pg.Pool({
    connectionString: url,
    max: 3,
    connectionTimeoutMillis: 12000,
    idleTimeoutMillis: 20000,
  });
  pool.on('error', (error) => console.error('Conexión PostgreSQL inactiva:', error.code));
  return {
    engine: 'PostgreSQL',
    query: (sql, args) => pool.query(sql, args),
    async transaction(work) {
      const connection = await pool.connect();
      try {
        await connection.query('BEGIN');
        const result = await work({
          query: (sql, args) => connection.query(sql, args),
          exec: (sql) => connection.query(sql),
        });
        await connection.query('COMMIT');
        return result;
      } catch (error) {
        await connection.query('ROLLBACK');
        throw error;
      } finally {
        connection.release();
      }
    },
    close: () => pool.end(),
  };
}
export async function migrate(
  db,
  file = fileURLToPath(new URL('../db/001_dispatch.sql', import.meta.url)),
) {
  const schema = await readFile(file, 'utf8');
  await db.transaction(async (tx) => {
    if (db.engine === 'PostgreSQL') await tx.query('SELECT pg_advisory_xact_lock(7023901)::text');
    await tx.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    const existing = await tx.query('SELECT version FROM schema_migrations WHERE version = 1');
    if (existing.rows.length) return;
    await tx.exec(schema);
    await tx.query('INSERT INTO schema_migrations(version) VALUES (1)');
  });
}
