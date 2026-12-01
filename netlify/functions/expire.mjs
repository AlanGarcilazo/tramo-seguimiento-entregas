import { postgres } from '../../api/database.mjs';

export default async function expire() {
  if (!process.env.DATABASE_URL) return;
  const db = postgres(process.env.DATABASE_URL);
  try {
    await db.query('DELETE FROM workspaces WHERE expires_at <= now()');
  } finally {
    await db.close();
  }
}
export const config = { schedule: '24 7 * * *' };
