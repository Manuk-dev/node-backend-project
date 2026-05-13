import { Request, Response } from "express";
import { BatchService } from "../services/batch";
import logger from "../utils/logger";
import { BATCH_RESPONSE_MSG } from "../utils/consts/responseMsg";

const getBatchProgress = (req: Request, res: Response) => {
  const { jobId } = req.params;

  if (!jobId) {
    return res.status(400).json({
      success: false,
      message: BATCH_RESPONSE_MSG.JOB_ID_REQUIRED
    });
  }

  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  res.write(`retry: 1000\n\n`);

  logger.debug(`BATCH CONTROLLER: Starting SSE for batch progress, jobId: ${jobId}`);

  const start = Date.now();
  const maxWaitMs = 30000;

  const interval = setInterval(async () => {
    try {
      const result = await BatchService.getBatchProgress(jobId);

      if (result.success && result.data) {
        res.write(`data: ${JSON.stringify(result.data)}\n\n`);

        if (result.data.isComplete) {
          clearInterval(interval);
          res.end();
          logger.debug(`BATCH CONTROLLER: SSE completed for batch job ${jobId}`);
        }
      } else {
        const waited = Date.now() - start;
        if (waited >= maxWaitMs) {
          clearInterval(interval);
          res.write(`data: ${JSON.stringify({ error: result.message })}\n\n`);
          res.end();
          logger.warn(`BATCH CONTROLLER: No progress found for batch job ${jobId} after waiting ${waited}ms`);
        } else {
          res.write(`: waiting for progress for job ${jobId}\n\n`);
        }
      }
    } catch (error) {
      logger.error(`BATCH CONTROLLER: Error in SSE for batch job ${jobId}: ${error}`);
      clearInterval(interval);
      res.write(`data: ${JSON.stringify({ error: BATCH_RESPONSE_MSG.INTERNAL_SERVER_ERROR })}\n\n`);
      res.end();
    }
  }, 500);

  req.on('close', () => {
    clearInterval(interval);
    logger.debug(`BATCH CONTROLLER: Client disconnected from batch progress SSE, jobId: ${jobId}`);
  });
};

export const BatchController = {
  getBatchProgress,
};