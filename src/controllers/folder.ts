import { Request, Response } from 'express';

import { ResponseHandler } from '../utils/responseHandler';
import { CustomError } from '../utils/customError';

import { FOLDER_RESPONSE_MSG, SHARED_MESSAGES } from '../utils/consts/responseMsg';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { FolderService } from '../services';

const getFoldersAndFiles = async (req: Request, res: Response) => {
    const response = await FolderService.getFoldersAndFiles(req.query.parentId as string,req.query.search as string | null);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, FOLDER_RESPONSE_MSG.SUCCESS_GET_FOLDERS);
}

const getFolders = async (req: Request, res: Response) => {
  const response = await FolderService.getFolders(req.query.search as string | undefined);

  return ResponseHandler.sendResponse(
    res,
    req,
    response,
    RESPONSE_MSG_CODE.SUCCESS,
    FOLDER_RESPONSE_MSG.SUCCESS_GET_FOLDERS
  );
};

const createFolder = async (req: Request, res: Response) => {
  if (!req.user.isAdmin) {
    return ResponseHandler.sendResponse(
      res,
      req,
      new CustomError(
        SHARED_MESSAGES.ACCESS_DENIED,
        RESPONSE_MSG_CODE.ACCESS_DENIED,
        true
      ),
      RESPONSE_MSG_CODE.ACCESS_DENIED,
      SHARED_MESSAGES.ACCESS_DENIED
    );
  }

  const { folderName, parentId } = req.body;

  const response = await FolderService.createFolder(folderName, parentId);

  return ResponseHandler.sendResponse(
    res,
    req,
    response,
    RESPONSE_MSG_CODE.SUCCESS,
    FOLDER_RESPONSE_MSG.SUCCESS_CREATE_FOLDER
  );
};

const deleteFolder = async (req: Request, res: Response) => {
    if (!req.user.isAdmin) {
        return ResponseHandler.sendResponse(res, req, new CustomError(SHARED_MESSAGES.ACCESS_DENIED, RESPONSE_MSG_CODE.ACCESS_DENIED, true), RESPONSE_MSG_CODE.ACCESS_DENIED, SHARED_MESSAGES.ACCESS_DENIED);
    }

    const response = await FolderService.deleteFolder(req.params.id);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, FOLDER_RESPONSE_MSG.SUCCESS_DELETE_FOLDER);
}

const editFolder = async (req: Request, res: Response) => {
    if (!req.user.isAdmin) {
        return ResponseHandler.sendResponse(res, req, new CustomError(SHARED_MESSAGES.ACCESS_DENIED, RESPONSE_MSG_CODE.ACCESS_DENIED, true), RESPONSE_MSG_CODE.ACCESS_DENIED, SHARED_MESSAGES.ACCESS_DENIED);
    }

    const response = await FolderService.editFolder(req.params.id, req.body);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, FOLDER_RESPONSE_MSG.EDIT_FOLDER_SUCCESS);
}

export const FolderController = {
    getFolders,
    editFolder,
    createFolder,
    deleteFolder,
    getFoldersAndFiles
}
