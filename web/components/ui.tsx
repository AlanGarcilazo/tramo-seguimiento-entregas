'use client';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  Clock3,
  MapPin,
  Package,
  RefreshCw,
  Route,
  Truck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { states } from '../../shared/catalog.mjs';
import { initials, type Status } from '../lib/data';

export function Brand({ guest = false }: { guest?: boolean }) {
  const content = (
    <>
      <span className="brand-mark" aria-hidden="true">
        <i />
      </span>
      <span>
        tramo<span className="brand-dot">.</span>
      </span>
    </>
  );
  return guest ? (
    <span className="brand">{content}</span>
  ) : (
    <Link href="/" className="brand" aria-label="Tramo, panel de despacho">
      {content}
    </Link>
  );
}
export const stateIcon: Record<Status, LucideIcon> = {
  ready: Package,
  assigned: Route,
  transit: Truck,
  delivered: Check,
  incident: AlertCircle,
};
export function Badge({ status }: { status: Status }) {
  const Icon = stateIcon[status];
  return (
    <span className={'badge ' + status}>
      <Icon size={13} />
      {states[status]}
    </span>
  );
}
export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const index = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  return (
    <span aria-hidden="true" className={'avatar tone-' + index + (small ? ' small' : '')}>
      {initials(name)}
    </span>
  );
}
export function Modal({
  title,
  kicker,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  kicker?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={'modal' + (wide ? ' wide' : '')}
      aria-labelledby={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const box = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < box.left ||
            e.clientX > box.right ||
            e.clientY < box.top ||
            e.clientY > box.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-head">
        <div>
          {kicker && <p className="eyebrow">{kicker}</p>}
          <h2 id={label}>{title}</h2>
        </div>
        <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ErrorMessage({ error, retry }: { error?: Error | null; retry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="error-box">
      <AlertCircle size={18} />
      <span>{error.message}</span>
      {retry && (
        <button type="button" onClick={retry}>
          <RefreshCw size={15} /> Reintentar
        </button>
      )}
    </div>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Package size={25} />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      Cargando el despacho…
    </div>
  );
}
export function LocationTag() {
  return (
    <span className="location">
      <MapPin size={15} />
      Buenos Aires
    </span>
  );
}
export function Clock({ value }: { value: string }) {
  return (
    <span className="inline-time">
      <Clock3 size={14} />
      {value}
    </span>
  );
}
