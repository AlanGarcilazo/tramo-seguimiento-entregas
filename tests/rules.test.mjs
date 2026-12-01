import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { businessDate } from '../shared/catalog.mjs';
import { shipmentForm, transition, eventForm } from '../api/validation.mjs';

test('El despacho requiere asignación y una incidencia permite un nuevo intento', () => {
  assert.equal(transition('ready', 'assign'), 'assigned');
  assert.equal(transition('assigned', 'dispatch'), 'transit');
  assert.equal(transition('transit', 'incident'), 'incident');
  assert.equal(transition('incident', 'assign'), 'assigned');
  assert.throws(() => transition('ready', 'deliver'));
  assert.throws(() => transition('delivered', 'dispatch'));
});
test('Se validan fecha operativa, ventana, barrio y bultos', () => {
  const data = {
    commandId: randomUUID(),
    reference: 'F-11',
    recipient: 'Luna Sol',
    address: 'Vera 220',
    parcels: 1,
    dueDate: businessDate(),
    slot: 'morning',
    zone: 'palermo',
  };
  assert.equal(shipmentForm(data).recipient, 'Luna Sol');
  for (const patch of [
    { parcels: 0 },
    { parcels: 1.4 },
    { zone: 'otro' },
    { slot: '10' },
    { dueDate: '2025-02-30' },
    { commandId: 'sin-id' },
  ])
    assert.throws(() => shipmentForm({ ...data, ...patch }));
  assert.throws(() =>
    eventForm({ version: 1, commandId: randomUUID(), action: 'incident', reason: 'dato personal' }),
  );
  assert.equal(businessDate(new Date('2026-12-01T01:00:00Z')), '2026-11-30');
});
