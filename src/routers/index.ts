import express from "express";

import fileRouter from "./file"
import authRouter from "./auth";
import userRouter from "./user";
import taskRouter from "./task";
import batchRouter from "./batch";
import clientRouter from "./client";
import folderRouter from "./folder";
import packageRouter from "./package";
import paymentRouter from "./payment";
import webhookRouter from "./webhook";
import templateRouter from "./templates";
import dashboardRouter from './dashboard';
import notificationRouter from "./notification";

import { Authentication } from "../middleware/authentication";

const mainRouter = express.Router();

mainRouter.use("/auth", authRouter);
mainRouter.use("/user", userRouter);
mainRouter.use("/tasks", taskRouter);
mainRouter.use("/webhooks", webhookRouter);
mainRouter.use("/clients", Authentication.verifyToken, clientRouter);
mainRouter.use("/folders", Authentication.verifyToken, folderRouter);
mainRouter.use("/files", Authentication.verifyToken, fileRouter);
mainRouter.use("/templates", Authentication.verifyToken, templateRouter);
mainRouter.use("/batch", Authentication.verifyToken, batchRouter);
mainRouter.use('/dashboard', Authentication.verifyToken, dashboardRouter);
mainRouter.use("/notifications",Authentication.verifyToken, notificationRouter)
mainRouter.use("/payments", Authentication.verifyToken, paymentRouter);
mainRouter.use("/packages", Authentication.verifyToken, packageRouter);

export default mainRouter;
