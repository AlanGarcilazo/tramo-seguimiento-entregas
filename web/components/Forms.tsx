'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, type FormEvent } from 'react';
import { slots, vehicles, zones } from '../../shared/catalog.mjs';
import { refreshData, request, type Courier, type Shipment } from '../lib/data';
import { ErrorMessage, Modal } from './ui';

export function NewShipment({
  today,
  onClose,
  onSaved,
}: {
  today: string;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const client = useQueryClient(),
    token = useRef('');
  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => request<Shipment>('shipments', body),
    onSuccess: (s) => {
      refreshData(client);
      onSaved(s.id);
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (save.isPending) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    token.current ||= crypto.randomUUID();
    save.mutate({ ...data, parcels: Number(data.parcels), commandId: token.current });
  }
  const last = new Date(today + 'T12:00:00Z');
  last.setUTCDate(last.getUTCDate() + 90);
  return (
    <Modal
      title="Nuevo envío"
      kicker="DESPACHO"
      onClose={() => {
        if (!save.isPending) onClose();
      }}
    >
      <form className="form" onSubmit={submit}>
        <p className="form-intro">Cargá los datos del pedido. Después podés asignarle un repartidor.</p>
        <div className="form-grid">
          <label className="field">
            Referencia del pedido
            <input name="reference" placeholder="Ej. PED-503" required maxLength={64} autoFocus />
          </label>
          <label className="field">
            Cantidad de bultos
            <input name="parcels" type="number" min={1} max={50} defaultValue={1} required />
          </label>
          <label className="field span-2">
            Destinatario
            <input
              name="recipient"
              required
              minLength={2}
              maxLength={90}
              placeholder="Nombre y apellido"
            />
          </label>
          <label className="field span-2">
            Dirección de entrega
            <input name="address" required minLength={3} maxLength={150} placeholder="Calle y altura" />
          </label>
          <label className="field span-2">
            Barrio
            <select name="zone" defaultValue="" required>
              <option value="" disabled>
                Elegí un barrio
              </option>
              {zones.map((z) => (
                <option value={z.id} key={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Fecha prevista
            <input
              name="dueDate"
              type="date"
              min={today}
              max={last.toISOString().slice(0, 10)}
              defaultValue={today}
              required
            />
          </label>
          <label className="field">
            Franja horaria
            <select name="slot" defaultValue="full">
              {Object.entries(slots).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ErrorMessage error={save.error} />
        <div className="form-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button className="button primary" disabled={save.isPending}>
            {save.isPending ? 'Guardando…' : 'Crear envío'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function NewCourier({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (body: Record<string, FormDataEntryValue>) => request<Courier>('couriers', body),
    onSuccess: (c) => {
      refreshData(client);
      onSaved(c.name);
    },
  });
  return (
    <Modal
      title="Nuevo repartidor"
      kicker="EQUIPO"
      onClose={() => {
        if (!save.isPending) onClose();
      }}
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!save.isPending) save.mutate(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <label className="field">
          Nombre del repartidor
          <input name="name" required minLength={2} maxLength={70} autoFocus />
        </label>
        <label className="field">
          Vehículo
          <select name="vehicle" defaultValue="bike">
            {Object.entries(vehicles).map(([v, label]) => (
              <option value={v} key={v}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <ErrorMessage error={save.error} />
        <div className="form-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button className="button primary" disabled={save.isPending}>
            {save.isPending ? 'Guardando…' : 'Agregar repartidor'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
