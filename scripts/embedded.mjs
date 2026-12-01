import { PGlite } from '@electric-sql/pglite';

export async function embedded(directory) {
  const database = new PGlite(directory);
  await database.waitReady;
  return {
    engine: 'PGlite',
    query: (sql, args) => database.query(sql, args),
    transaction: (work) => database.transaction((tx) => work(tx)),
    close: () => database.close(),
  };
}
