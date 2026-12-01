import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createApp } from '../api/app.mjs';
import { localDb } from './local-db.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT || 4320);
const url = 'http://' + host + ':' + port;
function open() {
  if (process.env.BROWSER === 'none') return;
  const app =
    process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const child = spawn(app, [url], { detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => console.log('Abrí ' + url));
  child.unref();
}
async function start() {
  const root = resolve('web/out');
  if (!existsSync(resolve(root, 'index.html'))) throw new Error('Primero ejecutá npm run build.');
  if (process.argv.includes('--open')) {
    const active = await fetch(url + '/api/health', { signal: AbortSignal.timeout(700) })
      .then((r) => r.json())
      .catch(() => null);
    if (active?.service === 'tramo') {
      open();
      return;
    }
  }
  const db = await localDb();
  const app = createApp(db);
  app.use(express.static(root));
  const server = app.listen(port, host, () => {
    console.log('Tramo disponible en ' + url + ' · ' + db.engine);
    if (process.argv.includes('--open')) open();
  });
  server.on('error', async (err) => {
    console.error(err.message);
    await db.close();
    process.exitCode = 1;
  });
  for (const event of ['SIGINT', 'SIGTERM']) process.on(event, () => server.close(() => db.close()));
}
await start();
