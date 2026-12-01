import next from 'next';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
import { createApp } from '../api/app.mjs';
import { localDb } from './local-db.mjs';

const port = Number(process.env.PORT || 4320);
const frontend = next({ dev: true, dir: resolve('web'), hostname: '127.0.0.1', port });
await frontend.prepare();
const handle = frontend.getRequestHandler();
const db = await localDb();
const api = createApp(db);
const server = createServer((req, res) => {
  if (req.url?.startsWith('/api/')) api(req, res);
  else handle(req, res);
});
server.on('upgrade', frontend.getUpgradeHandler());
server.listen(port, '127.0.0.1', () => console.log('Tramo en desarrollo: http://127.0.0.1:' + port));
for (const event of ['SIGINT', 'SIGTERM'])
  process.on(event, () =>
    server.close(async () => {
      await frontend.close();
      await db.close();
    }),
  );
