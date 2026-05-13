import { Request, Response } from 'express';

import { ResponseHandler } from '../utils/responseHandler';
import { FileService } from "../services/file";

import { FILE_RESPONSE_MSG } from '../utils/consts/responseMsg';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';

const getFiles = async (req: Request, res: Response) => {
    const response = await FileService.getFiles(req.params.folderId);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, FILE_RESPONSE_MSG.GET_FILES_SUCCESS);
}

export const FileController = {
    getFiles,
}