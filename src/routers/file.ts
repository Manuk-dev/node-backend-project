import express from 'express';

import { ValidationSchemas } from '../utils/joi/schemas';
import { Validation } from '../middleware/validationData';
import { VALIDATION_TYPE } from "../utils/enum/global";
import { FileController } from "../controllers/file";

const fileRouter = express.Router();

fileRouter.get('/:folderId',Validation.validate(ValidationSchemas.getFileSchema, VALIDATION_TYPE.PARAMS), FileController.getFiles);

export default fileRouter;