import { Request, Response } from "express";
import { TemplateService } from "../services/template";
import { ResponseHandler } from "../utils/responseHandler";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import {SHARED_MESSAGES, TEMPLATE_RESPONSE_MSG} from "../utils/consts/responseMsg";
import { CustomError } from "../utils/customError";

const createTemplate = async (req: Request, res: Response) => {
  if (!req.file) {
    return ResponseHandler.sendResponse(
      res,
      req,
      null,
      RESPONSE_MSG_CODE.BAD_REQUEST,
      TEMPLATE_RESPONSE_MSG.TEMPLATE_FILE_NOT_PROVIDED
    );
  }

  const { folderId, fields, templateName } = req.body;
  const response = await TemplateService.createTemplate({
    templateName,
    folderId,
    fields: JSON.parse(fields),
    file: req.file,
  });
  
  return ResponseHandler.sendResponse(
    res,
    req,
    response,
    RESPONSE_MSG_CODE.SUCCESS,
    TEMPLATE_RESPONSE_MSG.TEMPLATE_CREATED_SUCCESSFULLY
  );
};

const getTemplateById = async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const response = await TemplateService.getTemplateById(id);

  return ResponseHandler.sendResponse(
    res,
    req,
    response,
    RESPONSE_MSG_CODE.SUCCESS,
    TEMPLATE_RESPONSE_MSG.TEMPLATE_RETRIEVED_SUCCESSFULLY
  );
};

const getTemplatesWithFolders = async (req: Request, res: Response) => {
  const response = await TemplateService.getTemplatesWithFolders({
    page: Number(req.query.page),
    limit: Number(req.query.limit),
    search: req.query.search as string,
  });

  return ResponseHandler.sendResponse(
    res,
    req,
    response,
    RESPONSE_MSG_CODE.SUCCESS,
    TEMPLATE_RESPONSE_MSG.TEMPLATES_RETRIEVED_SUCCESSFULLY
  );
};

const editTemplate = async (req: Request, res: Response) => {
  if (!req.user.isAdmin) {
    return ResponseHandler.sendResponse(res, req, new CustomError(SHARED_MESSAGES.ACCESS_DENIED, RESPONSE_MSG_CODE.ACCESS_DENIED, true), RESPONSE_MSG_CODE.ACCESS_DENIED, SHARED_MESSAGES.ACCESS_DENIED);
  }

  const response = await TemplateService.editTemplate(req.params.id, req.body);

  return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, TEMPLATE_RESPONSE_MSG.EDIT_TEMPLATE_SUCCESS);
}

const deleteTemplate = async (req: Request, res: Response) => {
  if (!req.user.isAdmin) {
    return ResponseHandler.sendResponse(res, req, new CustomError(SHARED_MESSAGES.ACCESS_DENIED, RESPONSE_MSG_CODE.ACCESS_DENIED, true), RESPONSE_MSG_CODE.ACCESS_DENIED, SHARED_MESSAGES.ACCESS_DENIED);
  }

  const response = await TemplateService.deleteTemplate(req.params.id);

  return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, TEMPLATE_RESPONSE_MSG.DELETE_TEMPLATE_SUCCESS);
}

const getTemplates = async (req: Request, res: Response) => {
  const response = await TemplateService.getTemplates({
    page: Number(req.query.page),
    limit: Number(req.query.limit),
    search: req.query.search as string,
  });

  return ResponseHandler.sendResponse(
      res,
      req,
      response,
      RESPONSE_MSG_CODE.SUCCESS,
      TEMPLATE_RESPONSE_MSG.TEMPLATE_RETRIEVED_SUCCESSFULLY
  );
};

export const TemplateController = {
  getTemplates,
  editTemplate,
  deleteTemplate,
  createTemplate,
  getTemplateById,
  getTemplatesWithFolders,
};
