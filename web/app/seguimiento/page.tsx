import { TrackingPage } from '../../components/TrackingPage';
export const metadata = { title: 'Seguimiento de tu envío', robots: { index: false, follow: false } };
export default function PublicTracking() {
  return <TrackingPage />;
}
