import express from "express";
import { UserController } from "../controllers";
import { Authentication } from "../middleware/authentication";
import { Validation } from "../middleware/validationData";
import { ValidationSchemas } from "../utils/joi/schemas";

const userRouter = express.Router();

userRouter.get("/me", Authentication.verifyToken, UserController.getUser);
userRouter.post(
  "/change-password",
  Authentication.verifyToken,
  Validation.validate(ValidationSchemas.changePassword),
  UserController.changePassword
);

export default userRouter;
