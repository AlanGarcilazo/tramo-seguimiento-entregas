'use client';
import Link from 'next/link';
import { Boxes, LayoutDashboard, Plus, Truck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { dateText, useBoard } from '../lib/data';
import { Dashboard } from './Dashboard';
import { ShipmentList } from './ShipmentList';
import { Team } from './Team';
import { NewCourier, NewShipment } from './Forms';
import { ShipmentDetail } from './ShipmentDetail';
import { Brand, ErrorMessage, Loading, LocationTag } from './ui';

type Page = 'panel' | 'envios' | 'equipo';
const sections = [
  { page: 'panel', href: '/', name: 'Panel', icon: LayoutDashboard, title: 'Panel de despacho' },
  { page: 'envios', href: '/envios/', name: 'Envíos', icon: Boxes, title: 'Envíos' },
  { page: 'equipo', href: '/equipo/', name: 'Equipo', icon: UsersRound, title: 'Equipo de reparto' },
] as const;

export function DispatchConsole({ page }: { page: Page }) {
  const board = useBoard();
  const [form, setForm] = useState<'shipment' | 'courier' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <header className="topbar">
        <div className="top-layout">
          <Brand />
          <nav className="main-nav" aria-label="Principal">
            {sections.map(({ page: key, href, name, icon: Icon }) => (
              <Link href={href} key={key} aria-current={page === key ? 'page' : undefined}>
                <Icon size={16} />
                {name}
              </Link>
            ))}
          </nav>
          <div className="workspace">
            <span className="workspace-icon">
              <Truck size={17} />
            </span>
            <span>Despacho demo</span>
          </div>
        </div>
      </header>
      <main id="contenido" className="shell">
        <header className="page-heading">
          <div>
            <div className="eyebrow heading-loc">
              <span className="live-dot" /> OPERACIÓN LOCAL <span aria-hidden="true">/</span> CABA
            </div>
            <h1>{sections.find((s) => s.page === page)?.title}</h1>
            <p className="subtitle">
              {page === 'panel'
                ? board.data
                  ? dateText(board.data.today, true)
                  : 'Distribución de última milla'
                : page === 'envios'
                  ? 'Buscá un envío y consultá su recorrido.'
                  : 'Asignaciones y vehículos de tu despacho.'}
            </p>
          </div>
          <button
            className="button primary"
            disabled={!board.data}
            onClick={() => {
              setNotice('');
              setForm(page === 'equipo' ? 'courier' : 'shipment');
            }}
          >
            <Plus size={18} />
            {page === 'equipo' ? 'Nuevo repartidor' : 'Nuevo envío'}
          </button>
        </header>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button type="button" onClick={() => setNotice('')} aria-label="Ocultar aviso">
              ×
            </button>
          </div>
        )}
        {board.error && <ErrorMessage error={board.error} retry={() => void board.refetch()} />}
        {board.isPending && <Loading />}
        {board.data &&
          (page === 'panel' ? (
            <Dashboard board={board.data} onSelect={setSelected} />
          ) : page === 'envios' ? (
            <ShipmentList board={board.data} onSelect={setSelected} />
          ) : (
            <Team board={board.data} />
          ))}
      </main>
      <footer className="footer">
        <span>
          Tramo <span className="footer-rule">/</span> Demostración con datos ficticios
        </span>
        <LocationTag />
      </footer>
      {form === 'shipment' && board.data && (
        <NewShipment
          today={board.data.today}
          onClose={() => setForm(null)}
          onSaved={(id) => {
            setForm(null);
            setSelected(id);
          }}
        />
      )}
      {form === 'courier' && (
        <NewCourier
          onClose={() => setForm(null)}
          onSaved={(name) => {
            setForm(null);
            setNotice(name + ' ya forma parte del equipo.');
          }}
        />
      )}
      {selected && board.data && (
        <ShipmentDetail
          key={selected}
          id={selected}
          couriers={board.data.couriers}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
