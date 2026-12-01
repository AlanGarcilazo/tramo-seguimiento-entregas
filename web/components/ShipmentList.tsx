'use client';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { shipmentCode, states, zoneName, zones } from '../../shared/catalog.mjs';
import { dateText, type Board, type Courier, type Shipment } from '../lib/data';
import { Avatar, Badge, Empty } from './ui';

export function ShipmentTable({
  rows,
  couriers,
  onSelect,
}: {
  rows: Shipment[];
  couriers: Courier[];
  onSelect: (id: string) => void;
}) {
  if (!rows.length)
    return <Empty title="No hay envíos que coincidan">Probá con otro filtro o creá un envío.</Empty>;
  return (
    <div className="table-scroll">
      <table className="shipment-table">
        <thead>
          <tr>
            <th>Envío / pedido</th>
            <th>Destino</th>
            <th>Repartidor</th>
            <th>Estado</th>
            <th className="date-col">Fecha prevista</th>
            <th>
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const courier = couriers.find((c) => c.id === s.courierId);
            return (
              <tr key={s.id}>
                <td>
                  <button onClick={() => onSelect(s.id)} className="code-link mono">
                    {shipmentCode(s.number)}
                  </button>
                  <small>{s.reference}</small>
                </td>
                <td>
                  {zoneName(s.zone)}
                  <small>{s.recipient}</small>
                </td>
                <td>
                  {courier ? (
                    <span className="courier-cell">
                      <Avatar name={courier.name} small />
                      {courier.name}
                    </span>
                  ) : (
                    <span className="muted">Sin asignar</span>
                  )}
                </td>
                <td>
                  <Badge status={s.status} />
                </td>
                <td className="date-col">{dateText(s.dueDate)}</td>
                <td>
                  <button
                    className="row-arrow"
                    aria-label={'Abrir ' + shipmentCode(s.number)}
                    onClick={() => onSelect(s.id)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
const size = 8;
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function ShipmentList({ board, onSelect }: { board: Board; onSelect: (id: string) => void }) {
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState(''),
    [zone, setZone] = useState(''),
    [courier, setCourier] = useState(''),
    [page, setPage] = useState(1);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setStatus(p.get('estado') || '');
    setZone(p.get('barrio') || '');
    setCourier(p.get('repartidor') || '');
  }, []);
  const filtered = board.shipments.filter(
    (s) =>
      (!status || (status === 'active' ? s.status !== 'delivered' : s.status === status)) &&
      (!zone || s.zone === zone) &&
      (!courier || s.courierId === courier) &&
      (!search.trim() ||
        plain(
          [shipmentCode(s.number), s.reference, s.recipient, s.address, zoneName(s.zone)].join(' '),
        ).includes(plain(search.trim()))),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / size)),
    current = Math.min(page, pages);
  const reset = () => {
    setStatus('');
    setZone('');
    setCourier('');
    setSearch('');
    setPage(1);
  };
  return (
    <section className="surface">
      <div className="list-tools">
        <div className="search-field">
          <Search size={17} />
          <input
            aria-label="Buscar envíos"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por código, pedido o destinatario"
          />
        </div>
        <div className="filter-row">
          <SlidersHorizontal size={16} />
          <select
            aria-label="Filtrar por estado"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los estados</option>
            <option value="active">Envíos activos</option>
            {Object.entries(states).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por barrio"
            value={zone}
            onChange={(e) => {
              setZone(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los barrios</option>
            {zones.map((z) => (
              <option value={z.id} key={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por repartidor"
            value={courier}
            onChange={(e) => {
              setCourier(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todo el equipo</option>
            {board.couriers.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {(search || zone || courier || status) && (
            <button className="text-link" onClick={reset}>
              <X size={14} />
              Limpiar
            </button>
          )}
        </div>
      </div>
      <ShipmentTable
        rows={filtered.slice((current - 1) * size, current * size)}
        couriers={board.couriers}
        onSelect={onSelect}
      />
      <div className="pager">
        <span>
          {filtered.length} {filtered.length === 1 ? 'envío' : 'envíos'}
        </span>
        <div>
          <button
            aria-label="Página anterior"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="mono">
            {current} / {pages}
          </span>
          <button
            aria-label="Página siguiente"
            disabled={current >= pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
