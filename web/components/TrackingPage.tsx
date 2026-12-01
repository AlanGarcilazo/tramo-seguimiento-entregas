'use client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, MapPin, Package, RefreshCw } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { shipmentCode, slots, states, zoneName } from '../../shared/catalog.mjs';
import { dateText, HttpError, request, time, type Status, type Tracking } from '../lib/data';
import { Badge, Brand, ErrorMessage, Loading, LocationTag, stateIcon } from './ui';
const notes: Record<Status, string> = {
  ready: 'El comercio preparó tu pedido para el despacho.',
  assigned: 'El pedido ya tiene un repartidor asignado.',
  transit: 'Tu pedido salió a reparto.',
  delivered: 'El repartidor confirmó la entrega.',
  incident: 'Hubo un inconveniente durante el reparto.',
};
function readCode(value: string) {
  const text = value.trim();
  try {
    return new URL(text).searchParams.get('codigo')?.trim() || text;
  } catch {
    return text;
  }
}
export function TrackingPage() {
  const [code, setCode] = useState(''),
    [input, setInput] = useState(''),
    [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => {
      setCode(new URLSearchParams(window.location.search).get('codigo') || '');
      setReady(true);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const query = useQuery({
    queryKey: ['tracking', code],
    queryFn: ({ signal }) =>
      request<Tracking>('tracking/' + encodeURIComponent(code), undefined, signal),
    enabled: !!code,
    retry: (n, e) => !(e instanceof HttpError && e.status === 404) && n < 1,
    refetchInterval: (q) => (q.state.data?.shipment.status === 'delivered' ? false : 15000),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = readCode(input);
    if (!next) return;
    window.history.pushState(null, '', '?codigo=' + encodeURIComponent(next));
    setCode(next);
  };
  const s = query.data?.shipment;
  return (
    <>
      <header className="topbar">
        <div className="guest-nav">
          <Brand guest />
          <span className="guest-tag">
            <Package size={16} />
            Seguimiento de entregas
          </span>
        </div>
      </header>
      <main className="tracking-shell">
        <p className="eyebrow heading-loc">
          <span className="live-dot" /> SEGUIMIENTO PÚBLICO
        </p>
        <h1>Seguí tu envío</h1>
        {!ready || (code && query.isPending) ? <Loading /> : null}
        {ready && (!code || query.error) && (
          <section className="surface track-entry">
            <h2>Consultar un envío</h2>
            {query.error && <ErrorMessage error={query.error} />}
            <form onSubmit={submit}>
              <label className="field">
                Enlace o código de seguimiento
                <input
                  value={input}
                  required
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Pegá el enlace que te envió el comercio"
                />
              </label>
              <button className="button primary">
                Consultar <ArrowRight size={16} />
              </button>
            </form>
          </section>
        )}
        {s && query.data && (
          <>
            <section className="track-hero">
              <div className="track-code">
                <span className="mono">{shipmentCode(s.number)}</span>
                <Badge status={s.status} />
              </div>
              <h2>{notes[s.status]}</h2>
              <div className="track-last">
                Último movimiento · {dateText(s.updatedAt)} a las {time(s.updatedAt)} h
              </div>
            </section>
            <div className="track-facts">
              <div className="surface">
                <MapPin size={21} />
                <span>
                  Barrio de entrega<strong>{zoneName(s.zone)}</strong>
                </span>
              </div>
              <div className="surface">
                <CalendarDays size={21} />
                <span>
                  Entrega prevista
                  <strong>
                    {dateText(s.dueDate)} · {slots[s.slot]}
                  </strong>
                </span>
              </div>
            </div>
            <section className="surface">
              <header className="card-head">
                <h2>Recorrido del envío</h2>
                <button
                  className="text-link"
                  disabled={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  <RefreshCw size={15} />
                  Actualizar
                </button>
              </header>
              <ol className="timeline public-timeline">
                {query.data.events
                  .slice()
                  .reverse()
                  .map((e, i) => {
                    const Icon = stateIcon[e.status];
                    return (
                      <li key={i}>
                        <span className={'event-icon ' + e.status}>
                          <Icon size={16} />
                        </span>
                        <div>
                          <strong>{states[e.status]}</strong>
                          {e.reason && <p>{e.reason}</p>}
                        </div>
                        <time>
                          {dateText(e.recordedAt)} · {time(e.recordedAt)}
                        </time>
                      </li>
                    );
                  })}
              </ol>
            </section>
          </>
        )}
      </main>
      <footer className="footer guest-footer">
        <span>Tramo · Demostración con datos ficticios</span>
        <LocationTag />
      </footer>
    </>
  );
}
