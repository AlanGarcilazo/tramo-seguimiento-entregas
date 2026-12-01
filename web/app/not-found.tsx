import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="tracking-shell">
      <h1>Página no encontrada</h1>
      <p>Revisá la dirección o volvé al panel.</p>
      <div>
        <Link className="button primary" href="/">
          Volver al despacho
        </Link>
      </div>
    </main>
  );
}
