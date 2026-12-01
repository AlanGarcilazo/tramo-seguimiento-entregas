'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, History, MapPin } from 'lucide-react';
import { useRef, useState } from 'react';
import { reasons, shipmentCode, slots, zoneName } from '../../shared/catalog.mjs';
import {
  activityLabel,
  dateText,
  HttpError,
  publicPath,
  refreshData,
  request,
  time,
  type Courier,
  type Detail,
} from '../lib/data';
import { Badge, ErrorMessage, Loading, Modal, stateIcon } from './ui';

type Command = {
  action: 'assign' | 'dispatch' | 'deliver' | 'incident';
  courierId?: string;
  reason?: string;
};
export function ShipmentDetail({
  id,
  couriers,
  onClose,
}: {
  id: string;
  couriers: Courier[];
  onClose: () => void;
}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['shipment', id],
    queryFn: ({ signal }) => request<Detail>('shipments/' + id, undefined, signal),
    refetchInterval: 20000,
  });
  const [courier, setCourier] = useState(''),
    [reason, setReason] = useState(''),
    [reported, setReported] = useState(false),
    [copied, setCopied] = useState(false),
    [fallback, setFallback] = useState('');
  const pendingKey = useRef({ body: '', id: '' });
  const save = useMutation({
    mutationFn: (command: Command) => {
      const version = query.data!.shipment.version;
      const body = JSON.stringify({ ...command, version });
      if (body !== pendingKey.current.body) pendingKey.current = { body, id: crypto.randomUUID() };
      return request<Detail>('shipments/' + id + '/events', {
        ...command,
        version,
        commandId: pendingKey.current.id,
      });
    },
    onSuccess: (data) => {
      client.setQueryData(['shipment', id], data);
      refreshData(client, id);
      setReported(false);
      setCourier('');
      setReason('');
    },
    onError: (e) => {
      if (e instanceof HttpError && e.status === 409) refreshData(client, id);
    },
  });
  const s = query.data?.shipment,
    events = query.data?.events || [];
  const copy = async () => {
    if (!s) return;
    const url = new URL(publicPath(s.publicToken), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setFallback(url);
    }
  };
  return (
    <Modal
      title={s ? shipmentCode(s.number) : 'Detalle del envío'}
      kicker="FICHA DE ENVÍO"
      onClose={() => {
        if (!save.isPending) onClose();
      }}
      wide
    >
      {query.isPending && <Loading />}
      <ErrorMessage error={query.error} retry={() => void query.refetch()} />
      {s && (
        <div className="detail-body">
          <div className="detail-title">
            <Badge status={s.status} />
            <span className="muted mono">{s.reference}</span>
          </div>
          <div className="detail-destination">
            <span className="section-icon">
              <MapPin size={20} />
            </span>
            <div>
              <strong>{s.address}</strong>
              <p>
                {zoneName(s.zone)} · {s.recipient}
              </p>
            </div>
          </div>
          <dl className="facts">
            <div>
              <dt>Fecha prevista</dt>
              <dd>
                {dateText(s.dueDate)} · {slots[s.slot]}
              </dd>
            </div>
            <div>
              <dt>Bultos</dt>
              <dd>{s.parcels}</dd>
            </div>
            <div>
              <dt>Repartidor</dt>
              <dd>{couriers.find((c) => c.id === s.courierId)?.name || 'Sin asignar'}</dd>
            </div>
          </dl>
          {s.status !== 'delivered' && (
            <fieldset className="ops" disabled={save.isPending}>
              <legend>Actualizar envío</legend>
              {['ready', 'assigned', 'incident'].includes(s.status) && (
                <div className="op-row">
                  <label className="field">
                    Repartidor
                    <select value={courier} onChange={(e) => setCourier(e.target.value)}>
                      <option value="">Elegí un repartidor</option>
                      {couriers
                        .filter((c) => s.status !== 'assigned' || s.courierId !== c.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button
                    className="button secondary"
                    disabled={!courier}
                    onClick={() => save.mutate({ action: 'assign', courierId: courier })}
                  >
                    {s.status === 'assigned' ? 'Reasignar' : 'Asignar'}
                  </button>
                </div>
              )}
              {s.status === 'assigned' && (
                <button className="button primary" onClick={() => save.mutate({ action: 'dispatch' })}>
                  Iniciar reparto
                </button>
              )}
              {s.status === 'transit' && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="button primary"
                      onClick={() => save.mutate({ action: 'deliver' })}
                    >
                      Confirmar entrega
                    </button>
                    <button
                      className="button secondary"
                      aria-expanded={reported}
                      onClick={() => setReported(!reported)}
                    >
                      Registrar incidencia
                    </button>
                  </div>
                  {reported && (
                    <div className="op-row">
                      <label className="field">
                        Motivo
                        <select value={reason} onChange={(e) => setReason(e.target.value)}>
                          <option value="">Elegí un motivo</option>
                          {reasons.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="button secondary"
                        disabled={!reason}
                        onClick={() => save.mutate({ action: 'incident', reason })}
                      >
                        Guardar incidencia
                      </button>
                    </div>
                  )}
                </>
              )}
              <ErrorMessage error={save.error} />
            </fieldset>
          )}
          <div className="tracking-links">
            <strong>Enlace del destinatario</strong>
            <div>
              <a className="text-link" href={publicPath(s.publicToken)} target="_blank" rel="noreferrer">
                Ver seguimiento <ExternalLink size={15} />
              </a>
              <button className="text-link" onClick={copy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}{' '}
                {copied ? 'Copiado' : 'Copiar enlace'}
              </button>
            </div>
            {fallback && (
              <label className="field">
                Enlace para copiar
                <input readOnly value={fallback} onFocus={(e) => e.target.select()} />
              </label>
            )}
          </div>
          <h3 className="line-title">
            <History size={17} />
            Historial del envío
          </h3>
          <ol className="timeline">
            {events
              .slice()
              .reverse()
              .map((e) => {
                const Icon = stateIcon[e.status];
                return (
                  <li key={e.id}>
                    <span className={'event-icon ' + e.status}>
                      <Icon size={15} />
                    </span>
                    <div>
                      <strong>{activityLabel[e.action]}</strong>
                      {e.detail && <p>{e.detail}</p>}
                    </div>
                    <time>
                      {dateText(e.recordedAt)} · {time(e.recordedAt)}
                    </time>
                  </li>
                );
              })}
          </ol>
        </div>
      )}
    </Modal>
  );
}
