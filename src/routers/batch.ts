import express from "express";
import { BatchController } from "../controllers/batch";
import { Validation } from "../middleware/validationData";
import { VALIDATION_TYPE } from "../utils/enum/global";
import { ValidationSchemas } from "../utils/joi/schemas";

const batchRouter = express.Router();

batchRouter.get(
  "/progress/:jobId",
  Validation.validate(ValidationSchemas.batchProgressSchema, VALIDATION_TYPE.PARAMS),
  BatchController.getBatchProgress
);

export default batchRouter; 