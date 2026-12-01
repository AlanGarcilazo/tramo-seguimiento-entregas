import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { embedded } from './embedded.mjs';
import { postgres, migrate } from '../api/database.mjs';

export async function localDb() {
  const directory = resolve(process.env.TRAMO_DATA_DIR || '.local/data');
  if (!process.env.DATABASE_URL) await mkdir(directory, { recursive: true });
  const db = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : await embedded(directory);
  await migrate(db);
  await db.query('DELETE FROM workspaces WHERE expires_at <= now()');
  return db;
}
