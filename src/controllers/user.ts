import { Request, Response } from "express";
import { ResponseHandler } from "../utils/responseHandler";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import { USER_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { UserService } from "../services";
import { CustomError } from "../utils/customError";

const getUser = async (req: Request, res: Response) => {
  const user = UserService.getUser(req.user || null);

  if (!(user instanceof CustomError)) delete user.password;

  return ResponseHandler.sendResponse(
    res,
    req,
    user,
    RESPONSE_MSG_CODE.SUCCESS,
    USER_RESPONSE_MSG.GET_USER_SUCCESS
  );
};

const changePassword = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { previousPassword, newPassword } = req.body;
  const result = await UserService.changePassword(
    userId,
    previousPassword,
    newPassword
  );

  return ResponseHandler.sendResponse(
    res,
    req,
    result,
    RESPONSE_MSG_CODE.SUCCESS,
    "Password changed successfully"
  );
};

export const UserController = {
  getUser,
  changePassword,
};
