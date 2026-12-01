import { cp, mkdir, mkdtemp, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const root = process.cwd();
const temp = await mkdtemp(join(tmpdir(), 'tramo-pack-'));
const stage = join(temp, 'Tramo');
await mkdir(stage);
for (const item of [
  'api',
  'db',
  'shared',
  'web/out',
  'Iniciar-Tramo.cmd',
  'scripts/start.mjs',
  'scripts/local-db.mjs',
  'scripts/embedded.mjs',
  'README.md',
  'package.json',
]) {
  const dest = join(stage, item);
  await mkdir(dirname(dest), { recursive: true });
  await cp(join(root, item), dest, { recursive: true });
}

// Preserve npm's nested dependency layout and the exact packages installed by npm ci.
const copied = new Set();
async function copyPackage(name, from, optional = false) {
  let folder = from;
  while (folder === root || folder.startsWith(root + sep)) {
    const src = join(folder, 'node_modules', name);
    if (existsSync(join(src, 'package.json'))) {
      if (copied.has(src)) return;
      copied.add(src);
      const dest = join(stage, relative(root, src));
      await mkdir(dirname(dest), { recursive: true });
      await cp(src, dest, { recursive: true });
      const pkg = JSON.parse(await readFile(join(src, 'package.json'), 'utf8'));
      const required = Object.keys(pkg.dependencies || {});
      for (const dep of required) await copyPackage(dep, src, Boolean(pkg.optionalDependencies?.[dep]));
      for (const dep of Object.keys(pkg.optionalDependencies || {}))
        if (!required.includes(dep)) await copyPackage(dep, src, true);
      return;
    }
    folder = dirname(folder);
  }
  if (!optional) throw new Error('Falta una dependencia instalada: ' + name);
}
for (const dep of ['express', 'pg', '@electric-sql/pglite']) await copyPackage(dep, root);

// Launch the actual packaged server with an empty database outside the bundle.
const port = '14320';
const child = spawn(process.execPath, ['scripts/start.mjs'], {
  cwd: stage,
  env: { ...process.env, PORT: port, DATABASE_URL: '', TRAMO_DATA_DIR: join(temp, 'smoke-db') },
  stdio: 'inherit',
});
const ended = once(child, 'exit');
let healthy = false;
try {
  for (let tries = 0; tries < 40 && !healthy; tries++) {
    if (child.exitCode !== null) break;
    const res = await fetch('http://127.0.0.1:' + port + '/api/board').catch(() => null);
    if (res?.ok) {
      const board = await res.json();
      healthy = board.shipments?.length === 12 && board.couriers?.length === 4;
    }
    if (!healthy) await delay(450);
  }
  if (!healthy) throw new Error('El paquete local no pudo iniciar su despacho de prueba.');
} finally {
  if (child.exitCode === null) child.kill();
  await ended;
}
const archive = resolve(process.argv[2] || 'Tramo-Windows.zip');
execFileSync('zip', ['-q', '-r', archive, 'Tramo'], { cwd: temp });
console.log(
  'Paquete verificado:',
  archive,
  '(' + Math.round((await stat(archive)).size / 1024) + ' KiB)',
);
