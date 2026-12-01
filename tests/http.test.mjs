import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../api/app.mjs';
import { migrate, postgres } from '../api/database.mjs';
import { embedded } from '../scripts/embedded.mjs';

test('Dos operadores, un destinatario y una entrega completa sobre SQL', async (t) => {
  const db = process.env.TEST_DATABASE_URL ? postgres(process.env.TEST_DATABASE_URL) : await embedded();
  const cleanup = [];
  let server;
  t.after(async () => {
    for (const cookie of cleanup) await db.query('DELETE FROM workspaces WHERE id=$1', [cookie]);
    if (server) await new Promise((resolve) => server.close(resolve));
    await db.close();
  });
  await migrate(db);
  await migrate(db);
  server = createApp(db).listen(0, '127.0.0.1');
  await new Promise((ok, fail) => server.once('listening', ok).once('error', fail));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const call = async (path, cookie = '', input, extra = {}) => {
    const r = await fetch(base + path, {
      method: input === undefined ? 'GET' : 'POST',
      headers: { cookie, 'content-type': 'application/json', ...extra },
      body: input === undefined ? undefined : JSON.stringify(input),
    });
    return {
      status: r.status,
      cookie: r.headers.get('set-cookie')?.split(';')[0],
      data: await r.json(),
    };
  };
  const a = await call('board'),
    b = await call('board');
  assert.equal(a.status, 200);
  assert.equal(a.data.shipments.length, 12);
  assert.equal(b.data.couriers.length, 4);
  assert.notEqual(a.cookie, b.cookie);
  const { createHash } = await import('node:crypto');
  for (const session of [a, b]) {
    const hash = createHash('sha256').update(session.cookie.split('=')[1]).digest('hex');
    cleanup.push((await db.query('SELECT id FROM workspaces WHERE session_hash=$1', [hash])).rows[0].id);
  }
  const input = {
    recipient: 'Ana Ficticia',
    reference: 'WEB-220',
    address: 'Ejemplo 123',
    zone: 'palermo',
    dueDate: a.data.today,
    slot: 'afternoon',
    parcels: 2,
    commandId: randomUUID(),
  };
  assert.equal((await call('shipments', '', input)).status, 401);
  assert.equal(
    (await call('shipments', a.cookie, input, { origin: 'https://otro.example' })).status,
    403,
  );
  const [one, two] = await Promise.all([
    call('shipments', a.cookie, input),
    call('shipments', a.cookie, input),
  ]);
  assert.equal(one.status, 201, JSON.stringify(one.data));
  assert.equal(one.data.id, two.data.id);
  assert.equal((await call('shipments', a.cookie, { ...input, reference: 'diferente' })).status, 409);
  const id = one.data.id,
    path = 'shipments/' + id + '/events',
    publicPath = 'tracking/' + one.data.publicToken;
  assert.equal((await call('shipments/' + id, b.cookie)).status, 404);
  const courier = await call('couriers', a.cookie, { name: 'Reparto de prueba', vehicle: 'bike' });
  assert.equal(courier.status, 201);
  assert.equal(
    (await call('couriers', a.cookie, { name: 'REPARTO DE PRUEBA', vehicle: 'moto' })).status,
    409,
  );
  const send = (action, version, fields = {}) => ({
    action,
    version,
    commandId: randomUUID(),
    ...fields,
  });
  assert.equal((await call(path, a.cookie, send('deliver', 1))).status, 409);
  assert.equal(
    (await call(path, a.cookie, send('assign', 1, { courierId: b.data.couriers[0].id }))).status,
    400,
  );
  const assign = send('assign', 1, { courierId: courier.data.id });
  assert.equal((await call(path, a.cookie, assign)).data.shipment.status, 'assigned');
  assert.equal((await call(path, a.cookie, assign)).data.events.length, 2);
  assert.equal((await call(path, a.cookie, send('dispatch', 1))).status, 409);
  const raced = await Promise.all([
    call(path, a.cookie, send('dispatch', 2)),
    call(path, a.cookie, send('dispatch', 2)),
  ]);
  assert.deepEqual(raced.map((r) => r.status).sort(), [200, 409]);
  const exception = await call(path, a.cookie, send('incident', 3, { reason: 'Destinatario ausente' }));
  assert.equal(exception.data.shipment.status, 'incident');
  await call(path, a.cookie, send('assign', 4, { courierId: courier.data.id }));
  await call(path, a.cookie, send('dispatch', 5));
  assert.equal((await call(path, a.cookie, send('deliver', 6))).data.shipment.version, 7);
  const publicView = await call(publicPath);
  assert.equal(publicView.data.shipment.status, 'delivered');
  assert.equal(publicView.cookie, undefined);
  assert.equal(publicView.data.events.length, 7);
  assert.ok(!JSON.stringify(publicView.data).includes(input.recipient));
  assert.ok(!JSON.stringify(publicView.data).includes(input.address));
  assert.ok(!JSON.stringify(publicView.data).includes(courier.data.name));
  assert.ok(!JSON.stringify(publicView.data).includes(one.data.publicToken));
  assert.equal((await call('tracking/incorrecto')).status, 404);
  await db.query("UPDATE workspaces SET expires_at=now()-interval '1 minute' WHERE id=$1", [cleanup[0]]);
  assert.equal((await call(publicPath)).status, 404);
});
