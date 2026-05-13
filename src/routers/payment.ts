import express from "express";

import {PaymentController} from "../controllers/payment";
import {Validation} from "../middleware/validationData";
import {ValidationSchemas} from "../utils/joi/schemas";
import {VALIDATION_TYPE} from "../utils/enum/global";

const paymentRouter = express.Router();

paymentRouter.post("/checkout", Validation.validate(ValidationSchemas.checkout), PaymentController.createCheckoutSession)
paymentRouter.get("/history", Validation.validate(ValidationSchemas.paymentHistory,VALIDATION_TYPE.QUERY), PaymentController.getPaymentHistory)

export default paymentRouter;