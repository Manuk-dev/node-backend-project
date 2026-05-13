import { Request, Response } from 'express'
import { AUTH_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { ResponseHandler } from "../utils/responseHandler";
import { AuthService } from '../services';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { CORE } from '../config/environments';
import { CustomError } from '../utils/customError';

const signup = async (req: Request, res: Response) => {
    const response = await AuthService.signup(req.body);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, AUTH_RESPONSE_MSG.SIGNUP_SUCCESS);
}

const verifyEmail = async (req: Request, res: Response) => {
    const response = await AuthService.verifyEmail(req.body.token)

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, AUTH_RESPONSE_MSG.VERIFY_SUCCESSFUL)
}

const login = async (req: Request, res: Response) => {
    const response = await AuthService.login(req.body);

    return ResponseHandler.sendResponse(res, req, response, RESPONSE_MSG_CODE.SUCCESS, AUTH_RESPONSE_MSG.SIGN_IN_SUCCESSFUL)
}

const googleCallback = async (req: Request, res: Response) => {
    const user = req.user;
    const response = await AuthService.googleAuth(user);

    if (!CustomError.isError(response) && response.accessToken) {
        return res.redirect(`${CORE.CLIENT_URL}/auth/google/success?token=${response.accessToken}`);
    } else {
        const clientUrl = CORE.CLIENT_URL || 'http://localhost:3000';
        return res.redirect(`${clientUrl}/auth/google/error`);
    }
};

export const AuthController = {
    signup,
    verifyEmail,
    login,
    googleCallback,
}