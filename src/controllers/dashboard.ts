import { Request, Response } from 'express';
import { DashboardService } from '../services/dashboard';
import { ResponseHandler } from '../utils/responseHandler';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { DASHBOARD_RESPONSE_MSG } from '../utils/consts/responseMsg';

const getSummary = async (req: Request, res: Response) => {
  const userId = req.user.id;

  const summary = await DashboardService.getSummary(userId);

  return ResponseHandler.sendResponse(
    res,
    req,
    summary,
    RESPONSE_MSG_CODE.SUCCESS,
    DASHBOARD_RESPONSE_MSG.DASHBOARD_SUMMARY_FETCHED_SUCCESSFULLY
  );
};

export const DashboardController = {
  getSummary,
}; 