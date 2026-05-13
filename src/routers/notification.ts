import express from "express";

import {NotificationController} from "../controllers/notification";
import {Validation} from "../middleware/validationData";
import {ValidationSchemas} from "../utils/joi/schemas";
import {Authentication} from "../middleware/authentication";

const notificationRouter = express.Router();

notificationRouter.get(
    '/notifications',
    Authentication.verifyToken,
    NotificationController.getUserNotifications
);

notificationRouter.put(
    '/',
    Validation.validate(ValidationSchemas.updateAsReadNotifications),
    NotificationController.updateAsReadNotifications
)

export default notificationRouter