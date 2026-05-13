import { io } from '../../index';
import { getUserSockets } from './socketUserMap';

export function emitNotification(userId: string, notification: any) {
  const sockets = getUserSockets(userId);
  sockets.forEach(socketId => {
    io.to(socketId).emit('notification', notification);
  });
} 