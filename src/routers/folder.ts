import express from 'express';

import { Validation } from '../middleware/validationData';
import { ValidationSchemas } from '../utils/joi/schemas';
import { FolderController } from '../controllers';

import {VALIDATION_TYPE} from "../utils/enum/global";

const folderRouter = express.Router();

folderRouter.get('/folder-file',Validation.validate(ValidationSchemas.getFolderFilerSchema, VALIDATION_TYPE.QUERY), FolderController.getFoldersAndFiles);
folderRouter.get('/',Validation.validate(ValidationSchemas.getFolderSchema, VALIDATION_TYPE.QUERY), FolderController.getFolders);
folderRouter.post('/create-folder', Validation.validate(ValidationSchemas.createFolder), FolderController.createFolder);
folderRouter.delete('/delete-folder/:id',Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), FolderController.deleteFolder);
folderRouter.put('/edit-folder/:id', Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS),Validation.validate(ValidationSchemas.editFolder), FolderController.editFolder)
export default folderRouter;