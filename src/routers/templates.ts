import express from "express";
import { TemplateController } from "../controllers/template";
import { Validation } from "../middleware/validationData";
import { ValidationSchemas } from "../utils/joi/schemas";
import { documentUpload } from "../utils/upload";
import { VALIDATION_TYPE } from "../utils/enum/global";

const templateRouter = express.Router();

templateRouter.get("/",Validation.validate(ValidationSchemas.getTemplates, VALIDATION_TYPE.QUERY),TemplateController.getTemplates);
templateRouter.get("/get-templates-with-folders",Validation.validate(ValidationSchemas.getTemplatesWithFolders, VALIDATION_TYPE.QUERY),TemplateController.getTemplatesWithFolders);
templateRouter.post("/create", documentUpload.single('file'), Validation.validate(ValidationSchemas.createTemplate), TemplateController.createTemplate);
templateRouter.get("/:id", Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), TemplateController.getTemplateById);
templateRouter.put('/edit-template/:id',Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), Validation.validate(ValidationSchemas.fileNameSchema, VALIDATION_TYPE.BODY), TemplateController.editTemplate);
templateRouter.delete('/delete-template/:id',Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), TemplateController.deleteTemplate);

export default templateRouter;
