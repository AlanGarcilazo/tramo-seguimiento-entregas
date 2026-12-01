import { randomBytes, randomUUID } from 'node:crypto';
import { businessDate } from '../shared/catalog.mjs';

const team = [
  ['Lucía Méndez', 'bike'],
  ['Mateo Gil', 'moto'],
  ['Nora Paz', 'van'],
  ['Tomás Vidal', 'bike'],
];
const deliveries = [
  ['Casa Lino', 'Vera 482', 'villa-crespo', 'transit', 0, 'VL-572'],
  ['Julián Prado', 'Costa Rica 4410', 'palermo', 'ready', null, 'PA-218'],
  ['Alma Ríos', 'Arcos 2120', 'belgrano', 'delivered', 1, 'BR-037'],
  ['Estudio Laurel', 'Azcuénaga 1710', 'recoleta', 'assigned', 2, 'LA-291'],
  ['Inés Rojas', 'Colombres 465', 'almagro', 'transit', 3, 'VR-160'],
  ['Local Cobalto', 'Defensa 1042', 'san-telmo', 'incident', 1, 'CB-604'],
  ['Blas Salas', 'Formosa 311', 'caballito', 'transit', 2, 'IS-936'],
  ['Emma Acosta', 'Tucumán 1130', 'san-nicolas', 'assigned', 1, 'LP-441'],
  ['Taller Roble', 'Forest 412', 'chacarita', 'ready', null, 'TR-320'],
  ['Lola Rey', 'Junín 320', 'balvanera', 'delivered', 3, 'BR-042'],
  ['Librería Bruma', 'Moldes 1980', 'belgrano', 'ready', null, 'LB-514'],
  ['Simón Costa', 'Soler 5001', 'palermo', 'transit', 0, 'VA-160'],
];
export const publicToken = () => randomBytes(20).toString('base64url');

export async function seedWorkspace(tx, workspace, now = new Date()) {
  const couriers = team.map(([name, vehicle]) => ({ id: randomUUID(), name, vehicle }));
  const shipments = [];
  const events = [];
  for (const [index, [recipient, address, zone, status, driver, reference]] of deliveries.entries()) {
    const id = randomUUID();
    const end = now.getTime() - (4 + index * 7) * 60000;
    const steps = [['prepare', 'ready', '']];
    if (driver !== null) steps.push(['assign', 'assigned', couriers[driver].name]);
    if (['transit', 'delivered', 'incident'].includes(status)) steps.push(['dispatch', 'transit', '']);
    if (status === 'delivered') steps.push(['deliver', 'delivered', '']);
    if (status === 'incident') steps.push(['incident', 'incident', 'Destinatario ausente']);
    const at = (i) => new Date(end - (steps.length - 1 - i) * 18 * 60000).toISOString();
    shipments.push({
      id,
      number: 1049 - index,
      command_id: randomUUID(),
      public_token: publicToken(),
      reference,
      recipient,
      address,
      zone,
      parcels: index % 4 === 0 ? 2 : 1,
      due_date: businessDate(now),
      slot: index % 2 ? 'afternoon' : 'morning',
      status,
      courier_id: driver === null ? null : couriers[driver].id,
      version: steps.length,
      created_at: at(0),
      updated_at: at(steps.length - 1),
    });
    steps.forEach(([action, state, detail], i) =>
      events.push({
        shipment_id: id,
        command_id: randomUUID(),
        action,
        status: state,
        detail,
        recorded_at: at(i),
      }),
    );
  }
  await tx.query(
    `INSERT INTO couriers(workspace_id,id,name,vehicle)
    SELECT $1,r.* FROM jsonb_to_recordset($2::jsonb) AS r(id uuid,name text,vehicle text)`,
    [workspace, JSON.stringify(couriers)],
  );
  await tx.query(
    `INSERT INTO shipments(workspace_id,id,number,command_id,public_token,reference,recipient,address,zone,
      parcels,due_date,slot,status,courier_id,version,created_at,updated_at)
    SELECT $1,r.* FROM jsonb_to_recordset($2::jsonb) AS r(id uuid,number int,command_id uuid,public_token text,
      reference text,recipient text,address text,zone text,parcels int,due_date date,slot text,status text,
      courier_id uuid,version int,created_at timestamptz,updated_at timestamptz)`,
    [workspace, JSON.stringify(shipments)],
  );
  await tx.query(
    `INSERT INTO shipment_events(workspace_id,shipment_id,command_id,action,status,detail,recorded_at)
    SELECT $1,r.* FROM jsonb_to_recordset($2::jsonb) AS r(shipment_id uuid,command_id uuid,action text,
      status text,detail text,recorded_at timestamptz)`,
    [workspace, JSON.stringify(events)],
  );
}
