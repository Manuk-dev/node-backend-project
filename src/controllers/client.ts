import { Request, Response } from 'express';

import { CLIENT_RESPONSE_MSG } from '../utils/consts/responseMsg';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { ResponseHandler } from '../utils/responseHandler';
import { ClientService } from '../services/client';

const createClient = async (req: Request, res: Response) => {
    const response = await ClientService.createClient(req.body, req.user,req.subscription);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.CREATE_SUCCESS);
}

const getClients = async (req: Request, res: Response) => {
    const response = await ClientService.getClients(req.user.id, {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
        search: req.query.search as string,
    });

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.GET_CLIENTS_SUCCESS);
}

const createBatchClients = async (req: Request, res: Response) => {
    if (!req.file) {
        return ResponseHandler.sendResponse(
            res,
            req,
            null,
            RESPONSE_MSG_CODE.BAD_REQUEST,
            CLIENT_RESPONSE_MSG.CREATE_BATCH_CLIENTS_ERROR
        );
    }
    const jobId = req.body.jobId;
    if (!jobId) {
        return ResponseHandler.sendResponse(
            res,
            req,
            null,
            RESPONSE_MSG_CODE.BAD_REQUEST,
            'Missing jobId for batch client creation.'
        );
    }
    const response = await ClientService.createBatchClients(req.file, req.user.id, jobId, req.subscription);

    res.setHeader('Content-Disposition', 'attachment; filename=import_result.csv');
    res.setHeader('Content-Type', 'text/csv');

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.CREATE_BATCH_CLIENTS_SUCCESS, true);
}

const deleteClient = async (req: Request, res: Response) => {
    const response = await ClientService.deleteClient(req.user.id, req.params.id);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.DELETE_CLIENT_SUCCESS);
}

const editClient = async (req: Request, res: Response) => {
    const response = await ClientService.editClient(req.user.id, req.params.id, req.body);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.DELETE_CLIENT_SUCCESS);
}

const getClientsByTypeAndName = async (req: Request, res: Response) => {
    const response = await ClientService.getClientsByTypeAndName(req.user.id, {
        type: req.query.type as 'whatsApp' | 'email',
        value: req.query.value as string,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
    });

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.GET_CLIENTS_BY_TYPE_SUCCESS);
}

const downloadBatchClientsTemplate = async (req: Request, res: Response) => {
    const response = await ClientService.downloadBatchClientsTemplate();

    if (response instanceof Error) {
        return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, CLIENT_RESPONSE_MSG.DOWNLOAD_TEMPLATE_ERROR);
    }

    res.setHeader('Content-Disposition', 'attachment; filename=batch-clients-template.csv');
    res.setHeader('Content-Type', 'text/csv');

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, CLIENT_RESPONSE_MSG.DOWNLOAD_TEMPLATE_SUCCESS, true);
}



export const ClientController = {
    editClient,
    getClients,
    deleteClient,
    createClient,
    createBatchClients,
    getClientsByTypeAndName,
    downloadBatchClientsTemplate
}