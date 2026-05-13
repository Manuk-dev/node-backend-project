import {Request, Response} from "express";
import {ResponseHandler} from "../utils/responseHandler";

import {PAYMENT_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";
import {PaymentService} from "../services/payment";

const createCheckoutSession = async (req: Request, res: Response) => {
    const {packageId, language, coinId } = req.body;
    const userId = req.user.id;

    const response = await PaymentService.createCheckoutSession(userId, packageId, language, coinId)

    return ResponseHandler.sendResponse(
        res,
        req,
        response,
        RESPONSE_MSG_CODE.SUCCESS,
        PAYMENT_RESPONSE_MSG.CREATE_CHECKOUT_SESSION_SUCCESS
    );
};

const getPaymentHistory = async (req: Request, res: Response) => {
    const userId = req.user.id;

    const response = await PaymentService.getPaymentHistory(userId, {
        page: Number(req.query.page),
        limit: Number(req.query.limit)
    })

    return ResponseHandler.sendResponse(
        res,
        req,
        response,
        RESPONSE_MSG_CODE.SUCCESS,
        PAYMENT_RESPONSE_MSG.PAYMENT_HISTORY_ERROR
    );
};

export const PaymentController = {
    getPaymentHistory,
    createCheckoutSession,
}