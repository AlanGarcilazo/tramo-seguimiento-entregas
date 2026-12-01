import Link from 'next/link';
import { ArrowUpRight, Bike, Truck, Waypoints } from 'lucide-react';
import { vehicles } from '../../shared/catalog.mjs';
import type { Board } from '../lib/data';
import { Avatar } from './ui';
export function Team({ board }: { board: Board }) {
  return (
    <div className="team-grid">
      {board.couriers.map((c) => {
        const work = board.shipments.filter((s) => s.courierId === c.id);
        const active = work.filter((s) => s.status !== 'delivered').length;
        const Icon = c.vehicle === 'bike' ? Bike : c.vehicle === 'van' ? Truck : Waypoints;
        return (
          <article key={c.id} className="surface team-card">
            <div className="team-id">
              <Avatar name={c.name} />
              <div>
                <h2>{c.name}</h2>
                <span>
                  <Icon size={15} />
                  {vehicles[c.vehicle]}
                </span>
              </div>
            </div>
            <div className="workload">
              <div>
                <strong>{active}</strong>
                <span>Activos</span>
              </div>
              <div>
                <strong>{work.filter((s) => s.status === 'delivered').length}</strong>
                <span>Entregados</span>
              </div>
            </div>
            <Link href={'/envios/?repartidor=' + c.id} className="text-link">
              Ver envíos <ArrowUpRight size={15} />
            </Link>
          </article>
        );
      })}
    </div>
  );
}
