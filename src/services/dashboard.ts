import { prisma } from '../config/db';
import { CustomError } from '../utils/customError';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { DASHBOARD_RESPONSE_MSG } from '../utils/consts/responseMsg';

const getSummary = async (userId: string) => {
  try {
    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setUTCDate(startOfToday.getUTCDate() - startOfToday.getUTCDay()); // Sunday as start

    const signedToday = await prisma.trackStatusTime.count({
      where: {
        status: 'signed',
        time: { gte: startOfToday },
        track: { fromId: userId },
      },
    });

    const signedThisWeek = await prisma.trackStatusTime.count({
      where: {
        status: 'signed',
        time: { gte: startOfWeek },
        track: { fromId: userId },
      },
    });

    const userTasksCount = await prisma.task.count({
      where: {
        tracks: { some: { fromId: userId } },
      },
    });

    const clientsViewedCount = await prisma.trackStatusTime.count({
      where: {
        status: 'viewed',
        track: { fromId: userId },
      },
    });

    const allSignedCount = await prisma.trackStatusTime.count({
      where: {
        status: 'signed',
        track: { fromId: userId },
      },
    });

    return {
      signedToday,
      signedThisWeek,
      userTasksCount,
      clientsViewedCount,
      allSignedCount,
    };
  } catch (error) {
    return new CustomError(DASHBOARD_RESPONSE_MSG.ERROR_FETCHING_DASHBOARD_SUMMARY, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
  }
};

export const DashboardService = {
  getSummary,
}; 