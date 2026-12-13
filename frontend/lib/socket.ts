import { io, Socket } from 'socket.io-client';

let customerSocket: Socket | null = null;

const getSocketBaseUrl = (): string => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  return apiUrl.replace(/\/api\/?$/, '');
};

export const connectCustomerSocket = (): Socket => {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('bm_token') || localStorage.getItem('gm_token')
      : null;

  if (customerSocket) {
    customerSocket.auth = { token, client: 'customer' };
    if (!customerSocket.connected) {
      customerSocket.connect();
    }
    return customerSocket;
  }

  customerSocket = io(getSocketBaseUrl(), {
    withCredentials: true,
    auth: { token, client: 'customer' },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 8000,
  });

  return customerSocket;
};

export const disconnectCustomerSocket = (): void => {
  if (customerSocket) {
    customerSocket.disconnect();
    customerSocket = null;
  }
};
