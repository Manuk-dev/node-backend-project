import { getProgress } from "../utils/progressStore";
import logger from "../utils/logger";
import { BATCH_RESPONSE_MSG } from "../utils/consts/responseMsg";

const getBatchProgress = async (jobId: string) => {
  try {
    logger.debug(`BATCH SERVICE: Getting progress for batch job ${jobId}`);
    
    const progress = getProgress(jobId);
    if (!progress) {
      return {
        success: false,
        message: `${BATCH_RESPONSE_MSG.NO_PROGRESS_FOUND} ${jobId}`,
        data: null
      };
    }

    return {
      success: true,
      message: BATCH_RESPONSE_MSG.BATCH_PROGRESS_RETRIEVED_SUCCESSFULLY,
      data: progress
    };
  } catch (error) {
    logger.error(`BATCH SERVICE: Error getting batch progress: ${error}`);
    return {
      success: false,
      message: BATCH_RESPONSE_MSG.ERROR_GETTING_BATCH_PROGRESS,
      data: null
    };
  }
};

export const BatchService = {
  getBatchProgress,
}; 