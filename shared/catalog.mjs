export const zones = [
  { id: 'belgrano', name: 'Belgrano', x: 395, y: 75 },
  { id: 'palermo', name: 'Palermo', x: 482, y: 135 },
  { id: 'villa-crespo', name: 'Villa Crespo', x: 386, y: 196 },
  { id: 'chacarita', name: 'Chacarita', x: 318, y: 142 },
  { id: 'caballito', name: 'Caballito', x: 332, y: 276 },
  { id: 'almagro', name: 'Almagro', x: 464, y: 246 },
  { id: 'recoleta', name: 'Recoleta', x: 579, y: 180 },
  { id: 'balvanera', name: 'Balvanera', x: 560, y: 266 },
  { id: 'san-nicolas', name: 'San Nicolás', x: 655, y: 256 },
  { id: 'san-telmo', name: 'San Telmo', x: 657, y: 321 },
];
export const states = {
  ready: 'Preparado',
  assigned: 'Asignado',
  transit: 'En camino',
  delivered: 'Entregado',
  incident: 'Con incidencia',
};
export const slots = { morning: '09 a 13 h', afternoon: '13 a 18 h', full: '09 a 18 h' };
export const vehicles = { bike: 'Bicicleta', moto: 'Moto', van: 'Utilitario' };
export const reasons = ['Destinatario ausente', 'Domicilio inaccesible', 'Demora operativa'];
export const zoneName = (id) => zones.find((zone) => zone.id === id)?.name ?? id;
export const shipmentCode = (number) => 'TR-' + number;
export const businessDate = (date = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(date);
