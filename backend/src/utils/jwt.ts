import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { ENV } from '../config/env.js';

export interface TokenPayload {
  userId: string;
  role: 'customer' | 'admin';
  email?: string;
  phone?: string;
}

/**
 * Access Token: short-lived (1 hour) for secure API authorization
 */
export const generateToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, ENV.JWT_SECRET, {
    expiresIn: '1h',
  });
};

/**
 * Refresh Token: long-lived (30 days) stored in secure HTTP-only cookie
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, ENV.JWT_REFRESH_SECRET, {
    expiresIn: '30d',
  });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, ENV.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, ENV.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
  }) as TokenPayload;
};

/**
 * Sends both access token and refresh token via secure HTTP-only cookies
 */
export const sendAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken?: string,
  isAdminClient = false
): void => {
  const isProd = ENV.NODE_ENV === 'production';
  const accessCookieName = isAdminClient ? 'admin_token' : 'token';
  const refreshCookieName = isAdminClient ? 'admin_refreshToken' : 'refreshToken';

  // Access Token Cookie (1 hour)
  res.cookie(accessCookieName, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 60 * 60 * 1000, // 1 hour
    path: '/',
  });

  // Refresh Token Cookie (30 days)
  if (refreshToken) {
    res.cookie(refreshCookieName, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      path: '/',
    });
  }
};

/**
 * Clears both access token and refresh token cookies
 */
export const clearAuthCookies = (res: Response, isAdminClient = false): void => {
  const isProd = ENV.NODE_ENV === 'production';
  const accessCookieName = isAdminClient ? 'admin_token' : 'token';
  const refreshCookieName = isAdminClient ? 'admin_refreshToken' : 'refreshToken';

  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    expires: new Date(0),
    maxAge: 0,
    path: '/',
  };

  res.cookie(accessCookieName, '', cookieOptions);
  res.cookie(refreshCookieName, '', cookieOptions);
};

// Backward-compatible aliases
export const sendTokenCookie = (res: Response, token: string): void => {
  sendAuthCookies(res, token);
};

export const clearTokenCookie = (res: Response): void => {
  clearAuthCookies(res);
};
