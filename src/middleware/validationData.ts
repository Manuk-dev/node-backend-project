import { Response, Request, NextFunction } from "express";
import Joi from "joi";

import { VALIDATION_MESSAGES } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import { ResponseHandler } from "../utils/responseHandler";
import { VALIDATION_TYPE } from "../utils/enum/global";
import { CustomError } from "../utils/customError";

const validate = (schema: Joi.ObjectSchema, validationType: VALIDATION_TYPE = VALIDATION_TYPE.BODY) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const data = req[validationType]
        const { error } = schema.validate(data, {
            abortEarly: false,
            allowUnknown: true,
        });

        if (error) {
            const errors = error.details.map((detail) => detail.message).join(', ');
            return ResponseHandler.sendResponse(res, req, new CustomError(VALIDATION_MESSAGES.ERROR_VALIDATION_DATA, RESPONSE_MSG_CODE.BAD_REQUEST, true, { errors }), 0, VALIDATION_MESSAGES.ERROR_VALIDATION_DATA)
        }

        next();
    };
};

export const Validation = {
    validate
}