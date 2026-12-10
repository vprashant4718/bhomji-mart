import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { ENV } from '../config/env.js';
import { verifyToken, TokenPayload } from '../utils/jwt.js';

let ioInstance: SocketIOServer | null = null;

interface AuthenticatedSocket extends Socket {
  user?: TokenPayload;
}

const parseCookies = (cookieHeader?: string): Record<string, string> => {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  }
  return cookies;
};

const extractSocketToken = (socket: Socket): string | null => {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookies = parseCookies(socket.handshake.headers?.cookie);
  const clientType = socket.handshake.auth?.client;
  if (clientType === 'admin' && cookies.admin_token) {
    return cookies.admin_token;
  }
  return cookies.token || cookies.admin_token || null;
};

export const initSocketServer = (httpServer: http.Server): SocketIOServer => {
  const rawOrigins = [
    ...(ENV.CLIENT_URL ? ENV.CLIENT_URL.split(',') : []),
    ...(ENV.ADMIN_URL ? ENV.ADMIN_URL.split(',') : []),
    'http://localhost:3000',
    'http://localhost:5173',
  ];
  const allowedOrigins = rawOrigins
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.trim().replace(/\/+$/, '');
        if (
          allowedOrigins.includes(normalized) ||
          normalized.endsWith('.onrender.com') ||
          normalized.includes('localhost') ||
          normalized.includes('127.0.0.1')
        ) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // Authenticate every socket handshake via JWT
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const payload = verifyToken(token);
      if (!payload?.userId) {
        return next(new Error('Invalid authentication token'));
      }
      socket.user = payload;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const user = socket.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    // Every authenticated user joins their private user room
    socket.join(`user:${user.userId}`);

    // Admin users also join the shared admins room
    if (user.role === 'admin') {
      socket.join('admins');
    }

    socket.emit('socket:ready', {
      userId: user.userId,
      role: user.role,
    });
  });

  ioInstance = io;
  return io;
};

export const getSocketServer = (): SocketIOServer | null => ioInstance;

export const emitToAdmins = (event: string, payload: Record<string, any>): void => {
  if (!ioInstance) return;
  ioInstance.to('admins').emit(event, payload);
};

export const emitToUser = (
  userId: string | undefined | null,
  event: string,
  payload: Record<string, any>
): void => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};
