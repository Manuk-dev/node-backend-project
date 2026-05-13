import jwt from 'jsonwebtoken';

import { ResponseHandler } from "../utils/responseHandler";
import { CustomError } from "../utils/customError";
import { prisma } from "../config/db";

import { AUTH_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import { CORE } from "../config/environments";

import { NextFunction, Request, Response } from "express";
import { JwtPayloadITF } from "../utils/types";

const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return ResponseHandler.sendResponse(res, req, null, RESPONSE_MSG_CODE.UNAUTHORIZED, AUTH_RESPONSE_MSG.UNAUTHORIZED)
    }

    try {
        const decoded = jwt.verify(token, CORE.JWT_SECRET || '') as JwtPayloadITF;
        const user = await prisma.user.findUnique({
            where: {id: decoded.userId}, include: {
                Subscriptions: {
                    include: {
                        package: true
                    }
                }
            }
        });

        if (!user) {
            return ResponseHandler.sendResponse(res, req, null, RESPONSE_MSG_CODE.UNAUTHORIZED, AUTH_RESPONSE_MSG.UNAUTHORIZED)
        }

        req.user = user;

        next();
    } catch (error) {
        return ResponseHandler.sendResponse(res, req, new CustomError(AUTH_RESPONSE_MSG.UNAUTHORIZED, RESPONSE_MSG_CODE.UNAUTHORIZED, true), 0, '')
    }
};

export const Authentication = {
    verifyToken
}