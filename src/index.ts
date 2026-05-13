import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import passport from 'passport';

import mainRouter from './routers';
import { handleError } from './middleware/error';

import logger from './utils/logger';
import { CORE } from './config/environments';
import { prisma } from './config/db';
import { schedulerService } from './utils/types/scheduler';
import { socketAuthMiddleware } from './middleware/socketMiddleware';
import { addUserSocket, removeUserSocket } from './utils/socket/socketUserMap';
import './config/passport';

const app = express();
const PORT = CORE.PORT || 8000;

const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    credentials: true,
  },
});

io.use(socketAuthMiddleware);

io.on('connection', (socket) => {
  // @ts-ignore
  const userId = socket.userId;
  addUserSocket(userId, socket.id);
  logger.info(`SOCKET: User ${userId} connected with socket ${socket.id}`);

  socket.on('disconnect', () => {
    removeUserSocket(userId, socket.id);
    logger.info(`SOCKET: User ${userId} disconnected from socket ${socket.id}`);
  });
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const corsOptions = {
    origin: "*",
    credentials: true,
    optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

app.use(passport.initialize());

app.use((_, res, next) => {
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    next();
});

app.use('/api', mainRouter);

app.use(handleError);

httpServer.listen(PORT, async () => {
    try {
        await prisma.$connect();
        logger.info('APP: Database initiated successfully !')
        
        await schedulerService.initialize();
        logger.info('APP: Scheduler service initiated successfully !')
        
        logger.info(`APP: listening on port ${PORT}`);
    } catch (error) {
        logger.error(`APP: Error while listening server: ${error}`)
    }
});

process.on('SIGTERM', async () => {
    logger.info('APP: SIGTERM received, shutting down gracefully...');
    await schedulerService.shutdown();
    await prisma.$disconnect();
    process.exit(0);
});

process.on('SIGINT', async () => {
    logger.info('APP: SIGINT received, shutting down gracefully...');
    await schedulerService.shutdown();
    await prisma.$disconnect();
    process.exit(0);
});

export { io };
