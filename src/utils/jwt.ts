/**
 * JWT Token Utilities
 */

import jwt from 'jsonwebtoken';
import { config } from '../config';
import { ITokenPayload, ITokenPair } from '../interfaces';
import { AuthenticationError } from './errors';
import { Role } from '../types/prisma-shim';

export const generateTokenPair = (userId: string, email: string, role: Role): ITokenPair => {
  const accessPayload: ITokenPayload = { userId, email, role, type: 'access' };
  const refreshPayload: ITokenPayload = { userId, email, role, type: 'refresh' };

  const accessToken = jwt.sign(accessPayload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry as any,
    issuer: config.app.name,
    audience: 'finpay-client',
  });

  const refreshToken = jwt.sign(refreshPayload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiry as any,
    issuer: config.app.name,
    audience: 'finpay-client',
  });

  return { accessToken, refreshToken, expiresIn: config.jwt.accessExpiry };
};

export const verifyAccessToken = (token: string): ITokenPayload => {
  try {
    const payload = jwt.verify(token, config.jwt.accessSecret, {
      issuer: config.app.name,
      audience: 'finpay-client',
    }) as ITokenPayload;
    if (payload.type !== 'access') throw new AuthenticationError('Invalid token type');
    return payload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw new AuthenticationError('Access token has expired');
    if (error instanceof jwt.JsonWebTokenError) throw new AuthenticationError('Invalid access token');
    throw error;
  }
};

export const verifyRefreshToken = (token: string): ITokenPayload => {
  try {
    const payload = jwt.verify(token, config.jwt.refreshSecret, {
      issuer: config.app.name,
      audience: 'finpay-client',
    }) as ITokenPayload;
    if (payload.type !== 'refresh') throw new AuthenticationError('Invalid token type');
    return payload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw new AuthenticationError('Refresh token expired');
    if (error instanceof jwt.JsonWebTokenError) throw new AuthenticationError('Invalid refresh token');
    throw error;
  }
};

export const extractTokenFromHeader = (header?: string): string => {
  if (!header || !header.startsWith('Bearer ')) throw new AuthenticationError('No authorization token provided');
  return header.slice(7);
};
