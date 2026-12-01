'use client';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  CheckCheck,
  Layers3,
  PackageOpen,
  Radio,
  Route,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { shipmentCode, zoneName, zones } from '../../shared/catalog.mjs';
import { activityLabel, time, type Board } from '../lib/data';
import { Empty, stateIcon } from './ui';
import { ShipmentTable } from './ShipmentList';

export function Dashboard({ board, onSelect }: { board: Board; onSelect: (id: string) => void }) {
  const [zone, setZone] = useState('');
  const [metric, setMetric] = useState('');
  const { shipments, activity } = board;
  const metrics = [
    {
      key: 'active',
      label: 'Envíos activos',
      icon: Layers3,
      total: shipments.filter((s) => s.status !== 'delivered').length,
      tone: 'olive',
    },
    {
      key: 'ready',
      label: 'Por asignar',
      icon: PackageOpen,
      total: shipments.filter((s) => s.status === 'ready').length,
      tone: 'yellow',
    },
    {
      key: 'transit',
      label: 'En camino',
      icon: Truck,
      total: shipments.filter((s) => s.status === 'transit').length,
      tone: 'blue',
    },
    {
      key: 'delivered',
      label: 'Entregados',
      icon: CheckCheck,
      total: shipments.filter((s) => s.status === 'delivered').length,
      tone: 'green',
    },
  ];
  const visible = shipments.filter(
    (s) =>
      (!metric || (metric === 'active' ? s.status !== 'delivered' : s.status === metric)) &&
      (!zone || s.zone === zone),
  );
  const filter = new URLSearchParams();
  if (zone) filter.set('barrio', zone);
  if (metric) filter.set('estado', metric);
  const query = filter.toString();
  return (
    <div className="dashboard">
      <div className="metrics">
        {metrics.map(({ key, label, icon: Icon, total, tone }) => (
          <button
            key={key}
            type="button"
            className={'metric ' + (metric === key ? 'chosen' : '')}
            aria-pressed={metric === key}
            onClick={() => setMetric(metric === key ? '' : key)}
          >
            <span className={'metric-icon ' + tone}>
              <Icon size={21} />
            </span>
            <span className="metric-words">
              <span>{label}</span>
              <strong>{total.toString().padStart(2, '0')}</strong>
            </span>
            <ArrowDownRight className="metric-arrow" size={15} />
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <section className="surface map-card">
          <header className="card-head">
            <div className="section-label">
              <span className="section-icon">
                <Route size={18} />
              </span>
              <h2>Mapa de reparto</h2>
            </div>
            <span className="chip mono">CABA</span>
          </header>
          <div className="map-stage">
            <div className="map-plane">
              <img
                className="map-base"
                width="800"
                height="360"
                src="/mapa-caba.svg"
                alt="Esquema de la Ciudad de Buenos Aires"
              />
              <div className="map-anchors">
                {zones.map((z) => {
                  const count = shipments.filter(
                    (s) => s.zone === z.id && s.status !== 'delivered',
                  ).length;
                  if (!count) return null;
                  return (
                    <button
                      type="button"
                      key={z.id}
                      className={'map-pin ' + (zone === z.id ? 'selected' : '')}
                      style={{ left: z.x / 8 + '%', top: z.y / 3.6 + '%' }}
                      aria-label={z.name + ', ' + count + ' activos'}
                      aria-pressed={zone === z.id}
                      title={z.name + ' · ' + count + ' activos'}
                      onClick={() => setZone(zone === z.id ? '' : z.id)}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="map-foot">
            <span>
              <i className="pin-key" />
              Envíos activos por barrio
            </span>
            {zone ? (
              <button onClick={() => setZone('')}>{zoneName(zone)} ×</button>
            ) : (
              <span className="map-instruction">Elegí un punto</span>
            )}
          </div>
        </section>
        <section className="surface activity">
          <header className="card-head">
            <div className="section-label">
              <span className="section-icon">
                <Radio size={18} />
              </span>
              <h2>Actividad reciente</h2>
            </div>
          </header>
          <ol className="feed">
            {activity.slice(0, 5).map((item) => {
              const Icon = stateIcon[item.status];
              return (
                <li key={item.id}>
                  <button onClick={() => onSelect(item.shipmentId)}>
                    <span className={'event-icon ' + item.status}>
                      <Icon size={16} />
                    </span>
                    <span className="feed-copy">
                      <strong>{activityLabel[item.action]}</strong>
                      <small>
                        <span className="mono">{shipmentCode(item.number)}</span> · {zoneName(item.zone)}
                      </small>
                    </span>
                    <time>{time(item.recordedAt)}</time>
                  </button>
                </li>
              );
            })}
          </ol>
          {!activity.length && <Empty title="Todavía no hay movimientos" />}
        </section>
      </div>
      <section className="surface">
        <header className="card-head">
          <div>
            <h2>{query ? 'Envíos filtrados' : 'Últimos envíos'}</h2>
            {query && (
              <p className="filter-summary">
                {[zone && zoneName(zone), metrics.find((m) => m.key === metric)?.label]
                  .filter(Boolean)
                  .join(' · ')}{' '}
                <button
                  onClick={() => {
                    setZone('');
                    setMetric('');
                  }}
                >
                  Limpiar
                </button>
              </p>
            )}
          </div>
          <Link className="text-link" href={'/envios/' + (query ? '?' + query : '')}>
            Ver envíos <ArrowRight size={16} />
          </Link>
        </header>
        <ShipmentTable rows={visible.slice(0, 5)} couriers={board.couriers} onSelect={onSelect} />
      </section>
    </div>
  );
}
