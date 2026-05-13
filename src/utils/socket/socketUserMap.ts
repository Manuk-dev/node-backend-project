const userSocketMap = new Map<string, Set<string>>();

export function addUserSocket(userId: string, socketId: string) {
  if (!userSocketMap.has(userId)) userSocketMap.set(userId, new Set());
  userSocketMap.get(userId)!.add(socketId);
}

export function removeUserSocket(userId: string, socketId: string) {
  if (userSocketMap.has(userId)) {
    userSocketMap.get(userId)!.delete(socketId);
    if (userSocketMap.get(userId)!.size === 0) userSocketMap.delete(userId);
  }
}

export function getUserSockets(userId: string): string[] {
  return Array.from(userSocketMap.get(userId) || []);
} 