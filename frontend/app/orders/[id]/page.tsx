import OrderTrackingPage from './OrderTrackingClient';

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { id: 'tracking' },
    { id: 'latest' },
  ];
}

export default function OrderDetailPage() {
  return <OrderTrackingPage />;
}

