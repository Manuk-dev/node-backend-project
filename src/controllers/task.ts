import { Request, Response } from "express";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import { TASK_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { ResponseHandler } from "../utils/responseHandler";
import { TaskService } from "../services/task";
import { CustomError } from "../utils/customError";
import logger from "../utils/logger";

const createTask = async (req: Request, res: Response) => {
  if (!req.file) {
    logger.error("TASK CONTROLLER: No file provided");
    return ResponseHandler.sendResponse(
      res,
      req,
      null,
      RESPONSE_MSG_CODE.BAD_REQUEST,
      TASK_RESPONSE_MSG.TASK_FILE_NOT_PROVIDED
    );
  }

  const { fields, sentTime } = req.body;

  const taskData = {
    taskName: req.file.filename,
    fields: JSON.parse(fields),
    sentTime,
  };

  const task = await TaskService.createTask(req.user!.id, req.file, taskData, req.subscription);

  return ResponseHandler.sendResponse(
    res,
    req,
    task,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TASK_CREATED_SUCCESSFULLY
  );
};

const fillFields = async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const { clientId, fields } = req.body;

  if (!taskId) {
    return ResponseHandler.sendResponse(
      res,
      req,
      null,
      RESPONSE_MSG_CODE.BAD_REQUEST,
      TASK_RESPONSE_MSG.MISSING_TASK_ID
    );
  }

  const result = await TaskService.fillFields({
    taskId,
    clientId,
    fields,
  });

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TASK_FIELDS_FILLED_SUCCESSFULLY
  );
};

const getFillInfo = async (req: Request, res: Response) => {
  const { taskId, clientId } = req.params;

  const result = await TaskService.getFillInfo({ taskId, clientId });

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TASK_FILL_INFO_SUCCESS
  );
};

const sendReminder = async (req: Request, res: Response) => {
  const { taskId } = req.body;

  const result = await TaskService.sendReminder({
    taskId,
    userId: req.user!.id,
  });

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.REMINDER_SENT_SUCCESSFULLY
  );
};

const cancelTask = async (req: Request, res: Response) => {
  const { taskId } = req.body;

  const result = await TaskService.cancelTask({
    taskId,
    userId: req.user!.id,
  });

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TASK_CANCELED_SUCCESSFULLY
  );
};

const getTasksWithTracks = async (req: Request, res: Response) => {
  const { page, limit, status, search, from, to } = req.query;

  const result = await TaskService.getTasksWithTracks({
    userId: req.user!.id,
    page: page ? parseInt(page as string) : 1,
    limit: limit ? parseInt(limit as string) : 10,
    status: status as string,
    search: search as string,
    from: from ? parseInt(from as string) : undefined,
    to: to ? parseInt(to as string) : undefined
  });

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TRACKS_RETRIEVED_SUCCESSFULLY
  );
};

const createBulkTasks = async (req: Request, res: Response) => {
  if (!req.file) {
    logger.error("TASK CONTROLLER: No CSV file provided for bulk task creation");
    return ResponseHandler.sendResponse(
      res,
      req,
      null,
      RESPONSE_MSG_CODE.BAD_REQUEST,
      TASK_RESPONSE_MSG.CSV_FILE_NOT_PROVIDED
    );
  }

  const { templateId, jobId } = req.body;

  const result = await TaskService.createBulkTasks(
    req.user!,
    templateId,
    req.file,
    jobId,
    req.subscription
  );

  res.setHeader('Content-Disposition', 'attachment; filename=bulk_tasks_result.csv');
  res.setHeader('Content-Type', 'text/csv');

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.BULK_TASKS_CREATED_SUCCESSFULLY,
    true
  );
};

const getTaskById = async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const result = await TaskService.getTaskById(taskId, req.user!.id);

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    TASK_RESPONSE_MSG.TASK_RETRIEVED_SUCCESSFULLY
  );
};

const getFilledPdf = async (req: Request, res: Response) => {
  const { taskId } = req.params;
  const userId = req.user!.id;
  const pdfBuffer = await TaskService.generateFilledPdf(taskId, userId);
  if (!(pdfBuffer instanceof CustomError)) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=task_${taskId}_filled.pdf`);
    return res.send(pdfBuffer);
  }

  return ResponseHandler.sendResponse(res, req, pdfBuffer, RESPONSE_MSG_CODE.SUCCESS, TASK_RESPONSE_MSG.FILL_PDF_GENERATED_SUCCESSFULLY)
};

export const TaskController = {
  createTask,
  fillFields,
  getFillInfo,
  sendReminder,
  cancelTask,
  getTasksWithTracks,
  createBulkTasks,
  getTaskById,
  getFilledPdf
};
