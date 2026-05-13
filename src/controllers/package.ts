import {Request, Response} from "express";
import {ResponseHandler} from "../utils/responseHandler";

import {PACKAGE_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";
import {PackageService} from "../services/package";

const getPackages = async (req: Request, res: Response) => {
    const response = await PackageService.getPackages()

    return ResponseHandler.sendResponse(
        res,
        req,
        response,
        RESPONSE_MSG_CODE.SUCCESS,
        PACKAGE_RESPONSE_MSG.GETTING_PACKAGES_ERROR
    );
};

export const PackageController = {
    getPackages
}