import { businessDate, reasons, slots, vehicles, zones } from '../shared/catalog.mjs';
import { fail } from './errors.mjs';

export function uuid(value) {
  if (
    typeof value !== 'string' ||
    !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value)
  )
    fail(400, 'El identificador de la operación es inválido.');
  return value.toLowerCase();
}
function text(value, label, max, min = 2) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max)
    fail(400, 'Revisá ' + label + '.');
  return value.trim();
}
function choice(value, options, label) {
  if (!options.includes(value)) fail(400, 'Elegí ' + label + '.');
  return value;
}
export function shipmentForm(raw) {
  const date = raw.dueDate;
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    date < businessDate() ||
    date > businessDate(new Date(Date.now() + 90 * 86400000))
  )
    fail(400, 'Elegí una fecha de entrega entre hoy y los próximos 90 días.');
  if (!Number.isInteger(raw.parcels) || raw.parcels < 1 || raw.parcels > 50)
    fail(400, 'La cantidad de bultos debe estar entre 1 y 50.');
  return {
    commandId: uuid(raw.commandId),
    reference: text(raw.reference, 'la referencia del pedido', 64, 1),
    recipient: text(raw.recipient, 'el nombre del destinatario', 90),
    address: text(raw.address, 'la dirección de entrega', 150, 3),
    zone: choice(
      raw.zone,
      zones.map((z) => z.id),
      'un barrio de cobertura',
    ),
    dueDate: date,
    slot: choice(raw.slot, Object.keys(slots), 'una franja horaria'),
    parcels: raw.parcels,
  };
}
export function courierForm(raw) {
  return {
    name: text(raw.name, 'el nombre del repartidor', 70),
    vehicle: choice(raw.vehicle, Object.keys(vehicles), 'un vehículo'),
  };
}
export function eventForm(raw) {
  const action = choice(raw.action, ['assign', 'dispatch', 'deliver', 'incident'], 'una acción válida');
  if (!Number.isInteger(raw.version) || raw.version < 1) fail(400, 'Actualizá la ficha del envío.');
  return {
    action,
    version: raw.version,
    commandId: uuid(raw.commandId),
    courierId: action === 'assign' ? uuid(raw.courierId) : null,
    reason: action === 'incident' ? choice(raw.reason, reasons, 'un motivo de incidencia') : '',
  };
}
export function transition(status, action) {
  if (action === 'assign' && ['ready', 'assigned', 'incident'].includes(status)) return 'assigned';
  if (action === 'dispatch' && status === 'assigned') return 'transit';
  if (status === 'transit' && action === 'deliver') return 'delivered';
  if (status === 'transit' && action === 'incident') return 'incident';
  return fail(409, 'El envío no admite esa acción en su estado actual.');
}
