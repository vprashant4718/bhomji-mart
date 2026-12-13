import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './api';

let adminSocket: Socket | null = null;

const getSocketBaseUrl = (): string => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return apiUrl.replace(/\/api\/?$/, '');
};

export const connectAdminSocket = (): Socket => {
  const token = getAuthToken();

  if (adminSocket) {
    adminSocket.auth = { token, client: 'admin' };
    if (!adminSocket.connected) {
      adminSocket.connect();
    }
    return adminSocket;
  }

  adminSocket = io(getSocketBaseUrl(), {
    withCredentials: true,
    auth: { token, client: 'admin' },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 8000,
  });

  return adminSocket;
};

export const getAdminSocket = (): Socket | null => adminSocket;

export const disconnectAdminSocket = (): void => {
  if (adminSocket) {
    adminSocket.disconnect();
    adminSocket = null;
  }
};
