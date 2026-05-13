import express from "express";
import {WebhookController} from "../controllers/webhook";

const webhookRouter = express.Router();

webhookRouter.post('/cardcom', WebhookController.handlePaymentWebhook)

export default webhookRouter;