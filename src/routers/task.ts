import express from "express";
import { TaskController } from "../controllers";
import { Authentication } from "../middleware/authentication";
import { Validation } from "../middleware/validationData";
import { VALIDATION_TYPE } from "../utils/enum/global";
import { ValidationSchemas } from "../utils/joi/schemas";
import { documentUpload, csvUpload } from "../utils/upload";
import {Subscription} from "../middleware/subscription";

const taskRouter = express.Router();

taskRouter.post(
  "/create",
  Authentication.verifyToken,
  Subscription.subscriptionActiveCheck("document"),
  documentUpload.single('file'),
  TaskController.createTask
);

taskRouter.post(
  "/bulk-create",
  Authentication.verifyToken,
  Subscription.subscriptionActiveCheck("document"),
  csvUpload.single('file'),
  Validation.validate(ValidationSchemas.createBulkTasksSchema, VALIDATION_TYPE.BODY),
  TaskController.createBulkTasks
);

taskRouter.post(
  "/:taskId/fill-fields",
  Validation.validate(ValidationSchemas.fillFieldsBody, VALIDATION_TYPE.BODY),
  TaskController.fillFields
);

taskRouter.get(
  "/:taskId/client/:clientId/fill-info",
  Validation.validate(ValidationSchemas.fillInfoParams, VALIDATION_TYPE.PARAMS),
  TaskController.getFillInfo
);

taskRouter.post(
  "/send-reminder",
  Authentication.verifyToken,
  Validation.validate(ValidationSchemas.sendReminderBody, VALIDATION_TYPE.BODY),
  TaskController.sendReminder
);

taskRouter.post(
  "/cancel-task",
  Authentication.verifyToken,
  Validation.validate(ValidationSchemas.cancelTaskBody, VALIDATION_TYPE.BODY),
  TaskController.cancelTask
);

taskRouter.get(
  "/tasks",
  Authentication.verifyToken,
  Validation.validate(ValidationSchemas.getTracksQuery, VALIDATION_TYPE.QUERY),
  TaskController.getTasksWithTracks
);

taskRouter.get(
  "/:taskId/filled-pdf",
  Authentication.verifyToken,
  TaskController.getFilledPdf
);

taskRouter.get(
  "/:taskId",
  Authentication.verifyToken,
  Validation.validate(ValidationSchemas.getTaskById, VALIDATION_TYPE.PARAMS),
  TaskController.getTaskById
);

export default taskRouter;
