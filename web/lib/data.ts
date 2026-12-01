import { useQuery, type QueryClient } from '@tanstack/react-query';
import { states, vehicles, slots } from '../../shared/catalog.mjs';

export type Status = keyof typeof states;
export type Vehicle = keyof typeof vehicles;
export type Slot = keyof typeof slots;
export type Action = 'prepare' | 'assign' | 'dispatch' | 'deliver' | 'incident';
export interface Courier {
  id: string;
  name: string;
  vehicle: Vehicle;
}
export interface Shipment {
  id: string;
  number: number;
  reference: string;
  recipient: string;
  address: string;
  zone: string;
  parcels: number;
  dueDate: string;
  slot: Slot;
  status: Status;
  courierId: string | null;
  publicToken: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface EventItem {
  id: string;
  action: Action;
  status: Status;
  detail: string;
  recordedAt: string;
}
export interface Activity extends EventItem {
  shipmentId: string;
  number: number;
  zone: string;
}
export interface Board {
  shipments: Shipment[];
  couriers: Courier[];
  activity: Activity[];
  today: string;
}
export interface Detail {
  shipment: Shipment;
  events: EventItem[];
}
export interface Tracking {
  shipment: Pick<Shipment, 'number' | 'status' | 'zone' | 'dueDate' | 'slot' | 'updatedAt'>;
  events: { status: Status; reason: string; recordedAt: string }[];
}
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data == null)
    throw new HttpError(
      data?.message || 'La conexión se interrumpió. Volvé a intentar.',
      response.status,
    );
  return data as T;
}
export const useBoard = () =>
  useQuery({
    queryKey: ['board'],
    queryFn: ({ signal }) => request<Board>('board', undefined, signal),
    staleTime: 10000,
    refetchInterval: 30000,
  });
export function refreshData(client: QueryClient, id?: string) {
  void client.invalidateQueries({ queryKey: ['board'] });
  if (id) void client.invalidateQueries({ queryKey: ['shipment', id] });
}
export const time = (iso: string) =>
  new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date(iso));
export function dateText(iso: string, long = false) {
  const dateOnly = iso.length === 10;
  const timeZone = dateOnly ? 'UTC' : 'America/Argentina/Buenos_Aires';
  return new Intl.DateTimeFormat(
    'es-AR',
    long
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone }
      : { day: 'numeric', month: 'short', timeZone },
  ).format(new Date(dateOnly ? iso + 'T12:00:00Z' : iso));
}
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .filter((_, i, a) => i === 0 || i === a.length - 1)
    .join('')
    .toUpperCase();
export const publicPath = (token: string) => '/seguimiento/?codigo=' + encodeURIComponent(token);
export const activityLabel: Record<Action, string> = {
  prepare: 'Envío preparado',
  assign: 'Repartidor asignado',
  dispatch: 'Salió a reparto',
  deliver: 'Entrega confirmada',
  incident: 'Incidencia registrada',
};
