import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/dm-sans';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  icons: { icon: '/favicon.svg' },
  title: { default: 'Tramo · Panel de despacho', template: '%s · Tramo' },
  description: 'Preparación, despacho y seguimiento de entregas de última milla en Buenos Aires.',
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
