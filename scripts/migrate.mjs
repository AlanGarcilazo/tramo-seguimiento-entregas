import { migrate, postgres } from '../api/database.mjs';

if (process.argv.includes('--deployment') && process.env.CONTEXT !== 'production') {
  console.log('Las migraciones del sitio se ejecutan en producción.');
} else {
  if (!process.env.DATABASE_URL) throw new Error('Configurá DATABASE_URL para aplicar la migración.');
  const db = postgres(process.env.DATABASE_URL);
  try {
    await migrate(db);
    console.log('Esquema de despacho actualizado.');
  } finally {
    await db.close();
  }
}
