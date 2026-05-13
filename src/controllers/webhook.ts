import {ResponseHandler} from "../utils/responseHandler";
import {WebhookService} from "../services/webhook";

import {WEBHOOK_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";

import {Request, Response} from "express";

const handlePaymentWebhook = async (req: Request, res: Response) => {
    const response = await WebhookService.handleWebhookEvent(req.body);

    return ResponseHandler.sendResponse(
        res,
        req,
        response,
        RESPONSE_MSG_CODE.SUCCESS,
        WEBHOOK_RESPONSE_MSG.PAYMENT_WEBHOOK_EVENT_SUCCESS
    );
};

export const WebhookController = {
    handlePaymentWebhook,
}