import express from 'express';

import {Subscription} from "../middleware/subscription";
import {Validation} from '../middleware/validationData';
import {ClientController} from '../controllers/client';
import {ValidationSchemas} from '../utils/joi/schemas';
import {VALIDATION_TYPE} from "../utils/enum/global";
import { csvUpload } from '../utils/upload';

const clientRouter = express.Router();

clientRouter.post(
    '/create-client',
    Subscription.subscriptionActiveCheck("contact"),
    Validation.validate(ValidationSchemas.createClient),
    ClientController.createClient
);
clientRouter.delete('/delete-client/:id', Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), ClientController.deleteClient)
clientRouter.get('/', Validation.validate(ValidationSchemas.getClientsSchema, VALIDATION_TYPE.QUERY), ClientController.getClients);
clientRouter.get('/search', Validation.validate(ValidationSchemas.getClientsByTypeAndNameSchema, VALIDATION_TYPE.QUERY), ClientController.getClientsByTypeAndName);
clientRouter.put('/edit-client/:id', Validation.validate(ValidationSchemas.id, VALIDATION_TYPE.PARAMS), Validation.validate(ValidationSchemas.createClient), ClientController.editClient);
clientRouter.post(
    '/create-batch-clients',
    Subscription.subscriptionActiveCheck("contact"),
    csvUpload.single('file'),
    ClientController.createBatchClients
);
clientRouter.get('/download-template', ClientController.downloadBatchClientsTemplate);


export default clientRouter;