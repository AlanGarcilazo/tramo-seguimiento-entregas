import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { fail } from './errors.mjs';
import { seedWorkspace } from './seed.mjs';

const digest = (text) => createHash('sha256').update(text).digest('hex');
const week = 7 * 24 * 60 * 60;
export function operatorSession(db, secure) {
  const cookie = secure ? '__Host-tramo' : 'tramo_local';
  return async function session(req, res, next) {
    const token = (req.headers.cookie || '')
      .split(';')
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith(cookie + '='))
      ?.slice(cookie.length + 1);
    if (token && /^[\da-f]{64}$/.test(token)) {
      const found = await db.query(
        'SELECT id FROM workspaces WHERE session_hash=$1 AND expires_at>now()',
        [digest(token)],
      );
      if (found.rows[0]) {
        res.locals.workspace = found.rows[0].id;
        return next();
      }
    }
    if (req.method !== 'GET' || req.path !== '/board')
      return fail(401, 'La sesión venció. Volvé al tablero para abrir otro espacio de prueba.');
    const fresh = randomBytes(32).toString('hex');
    const id = randomUUID();
    await db.transaction(async (tx) => {
      await tx.query(
        "INSERT INTO workspaces(id,session_hash,expires_at) VALUES($1,$2,now()+interval '7 days')",
        [id, digest(fresh)],
      );
      await seedWorkspace(tx, id);
    });
    res.setHeader(
      'Set-Cookie',
      cookie +
        '=' +
        fresh +
        '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
        week +
        (secure ? '; Secure' : ''),
    );
    res.locals.workspace = id;
    next();
  };
}
