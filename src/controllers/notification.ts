import {Request, Response} from "express";
import {ResponseHandler} from "../utils/responseHandler";
import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";
import {NotificationService} from "../services/notification";
import {NOTIFICATIONS_RESPONSE_MSG} from "../utils/consts/responseMsg";

const updateAsReadNotifications = async (req: Request, res: Response) => {
    const { notificationIds } = req.body;

    const result = await NotificationService.updateAsReadNotifications(notificationIds);

    return ResponseHandler.sendResponse(
        res,
        req,
        result,
        RESPONSE_MSG_CODE.SUCCESS,
        NOTIFICATIONS_RESPONSE_MSG.SUCCESS_UPDATE_AS_READ_NOTIFICATIONS
    );
};

const getUserNotifications = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        return ResponseHandler.sendResponse(
            res,
            req,
            null,
            RESPONSE_MSG_CODE.UNAUTHORIZED,
            'User not authenticated'
        );
    }

    const result = await NotificationService.getUserNotifications(userId);

    return ResponseHandler.sendResponse(
        res,
        req,
        result,
        RESPONSE_MSG_CODE.SUCCESS,
        NOTIFICATIONS_RESPONSE_MSG.GET_USER_NOTIFICATIONS_SUCCESS
    );
};

export const NotificationController = {
    updateAsReadNotifications,
    getUserNotifications,
}