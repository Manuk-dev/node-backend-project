import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { CORE } from '../config/environments';
import { JwtPayloadITF } from '../utils/types';

export function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void) {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication error'));

  try {
    const payload = jwt.verify(token, CORE.JWT_SECRET || '') as JwtPayloadITF;
    // @ts-ignore
    socket.userId = payload.userId;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
} 