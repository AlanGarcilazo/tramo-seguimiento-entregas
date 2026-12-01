import { randomUUID } from 'node:crypto';
import { businessDate } from '../shared/catalog.mjs';
import { publicToken } from './seed.mjs';
import { fail } from './errors.mjs';
import { courierForm, eventForm, shipmentForm, transition, uuid } from './validation.mjs';

const shipmentColumns = `s.id, s.number, s.reference, s.recipient, s.address, s.zone, s.parcels,
  s.due_date::text AS "dueDate", s.slot, s.status, s.courier_id AS "courierId", s.public_token AS "publicToken",
  s.version, s.created_at AS "createdAt", s.updated_at AS "updatedAt"`;
const eventColumns = `id::text, action, status, detail, recorded_at AS "recordedAt"`;

export async function board(db, workspace) {
  const [shipments, couriers, activity] = await Promise.all([
    db.query(
      `SELECT ${shipmentColumns} FROM shipments s WHERE s.workspace_id=$1 ORDER BY s.updated_at DESC, s.number DESC`,
      [workspace],
    ),
    db.query('SELECT id,name,vehicle FROM couriers WHERE workspace_id=$1 ORDER BY name', [workspace]),
    db.query(
      `SELECT e.id::text, e.shipment_id AS "shipmentId", s.number, s.zone, e.action, e.status, e.detail, e.recorded_at AS "recordedAt"
      FROM shipment_events e JOIN shipments s ON s.id=e.shipment_id WHERE e.workspace_id=$1
      ORDER BY e.recorded_at DESC,e.id DESC LIMIT 9`,
      [workspace],
    ),
  ]);
  return {
    shipments: shipments.rows,
    couriers: couriers.rows,
    activity: activity.rows,
    today: businessDate(),
  };
}
export async function detail(db, workspace, id) {
  const result = await db.query(
    `SELECT ${shipmentColumns} FROM shipments s WHERE s.workspace_id=$1 AND s.id=$2`,
    [workspace, uuid(id)],
  );
  if (!result.rows.length) fail(404, 'No encontramos ese envío en tu despacho.');
  const events = await db.query(
    `SELECT ${eventColumns} FROM shipment_events WHERE workspace_id=$1 AND shipment_id=$2 ORDER BY id`,
    [workspace, id],
  );
  return { shipment: result.rows[0], events: events.rows };
}
export async function tracking(db, token) {
  if (!/^[\w-]{27}$/.test(token)) fail(404, 'El enlace es inválido o venció.');
  const found = await db.query(
    `SELECT s.id, s.number, s.zone, s.status, s.due_date::text AS "dueDate", s.slot, s.updated_at AS "updatedAt"
    FROM shipments s JOIN workspaces w ON w.id=s.workspace_id WHERE s.public_token=$1 AND w.expires_at>now()`,
    [token],
  );
  if (!found.rows.length) fail(404, 'El enlace es inválido o venció.');
  const { id, ...shipment } = found.rows[0];
  const history = await db.query(
    `SELECT status, recorded_at AS "recordedAt",
    CASE WHEN action='incident' THEN detail ELSE '' END AS reason FROM shipment_events WHERE shipment_id=$1 ORDER BY id`,
    [id],
  );
  return { shipment, events: history.rows };
}
export async function addCourier(db, workspace, body) {
  const { name, vehicle } = courierForm(body);
  try {
    const result = await db.query(
      'INSERT INTO couriers(workspace_id,id,name,vehicle) VALUES($1,$2,$3,$4) RETURNING id,name,vehicle',
      [workspace, randomUUID(), name, vehicle],
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === '23505') fail(409, 'Ya hay un repartidor con ese nombre.');
    throw error;
  }
}
export async function addShipment(db, workspace, body) {
  const form = shipmentForm(body);
  return db.transaction(async (tx) => {
    // Number allocation and replay detection share the workspace row lock.
    await tx.query('SELECT id FROM workspaces WHERE id=$1 FOR UPDATE', [workspace]);
    const existing = await tx.query(
      `SELECT ${shipmentColumns} FROM shipments s WHERE s.workspace_id=$1 AND s.command_id=$2`,
      [workspace, form.commandId],
    );
    if (existing.rows.length) {
      const previous = existing.rows[0];
      if (
        ['reference', 'recipient', 'address', 'zone', 'parcels', 'dueDate', 'slot'].some(
          (k) => previous[k] !== form[k],
        )
      )
        fail(409, 'La operación ya se guardó con otros datos.');
      return previous;
    }
    const next = await tx.query(
      'UPDATE workspaces SET next_number=next_number+1 WHERE id=$1 RETURNING next_number-1 AS number',
      [workspace],
    );
    const id = randomUUID();
    await tx.query(
      `INSERT INTO shipments(id,workspace_id,number,command_id,public_token,reference,recipient,address,zone,parcels,due_date,slot,status,created_at,updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'ready',now(),now())`,
      [
        id,
        workspace,
        next.rows[0].number,
        form.commandId,
        publicToken(),
        form.reference,
        form.recipient,
        form.address,
        form.zone,
        form.parcels,
        form.dueDate,
        form.slot,
      ],
    );
    await tx.query(
      `INSERT INTO shipment_events(workspace_id,shipment_id,command_id,action,status,recorded_at)
      VALUES($1,$2,$3,'prepare','ready',now())`,
      [workspace, id, form.commandId],
    );
    return (await tx.query(`SELECT ${shipmentColumns} FROM shipments s WHERE s.id=$1`, [id])).rows[0];
  });
}
export async function recordEvent(db, workspace, id, body) {
  uuid(id);
  const form = eventForm(body);
  return db.transaction(async (tx) => {
    const shipment = (
      await tx.query(
        'SELECT status,version,courier_id FROM shipments WHERE workspace_id=$1 AND id=$2 FOR UPDATE',
        [workspace, id],
      )
    ).rows[0];
    if (!shipment) fail(404, 'No encontramos ese envío en tu despacho.');
    const previous = (
      await tx.query(
        'SELECT action, detail FROM shipment_events WHERE shipment_id=$1 AND command_id=$2',
        [id, form.commandId],
      )
    ).rows[0];
    let courierId = shipment.courier_id;
    let note = form.reason;
    if (form.action === 'assign') {
      const courier = (
        await tx.query('SELECT name FROM couriers WHERE workspace_id=$1 AND id=$2', [
          workspace,
          form.courierId,
        ])
      ).rows[0];
      if (!courier) fail(400, 'Elegí un repartidor de tu equipo.');
      courierId = form.courierId;
      note = courier.name;
    }
    if (previous) {
      if (previous.action !== form.action || previous.detail !== note)
        fail(409, 'Esta operación ya se usó con otros datos.');
      return detail(tx, workspace, id);
    }
    if (shipment.version !== form.version)
      fail(409, 'El envío cambió en otra pestaña. Revisá el historial actualizado.');
    const state = transition(shipment.status, form.action);
    if (shipment.status === 'assigned' && form.action === 'assign' && courierId === shipment.courier_id)
      fail(409, 'Ese repartidor ya tiene asignado el envío.');
    await tx.query(
      'UPDATE shipments SET status=$1,courier_id=$2,version=version+1,updated_at=now() WHERE id=$3 AND workspace_id=$4',
      [state, courierId, id, workspace],
    );
    await tx.query(
      `INSERT INTO shipment_events(workspace_id,shipment_id,command_id,action,status,detail,recorded_at)
      VALUES($1,$2,$3,$4,$5,$6,now())`,
      [workspace, id, form.commandId, form.action, state, note],
    );
    return detail(tx, workspace, id);
  });
}
