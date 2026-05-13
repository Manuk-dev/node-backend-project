import express from 'express';
import { AuthController } from '../controllers';
import { Validation } from '../middleware/validationData';
import { ValidationSchemas } from '../utils/joi/schemas';
import passport from '../config/passport';
import {CORE} from "../config/environments";

const authRouter = express.Router();

authRouter.post('/signup', Validation.validate(ValidationSchemas.signup), AuthController.signup);
authRouter.post('/signin', Validation.validate(ValidationSchemas.login), AuthController.login);
authRouter.post('/verify-email', Validation.validate(ValidationSchemas.verifyEmail), AuthController.verifyEmail);
authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
authRouter.get('/google/callback', passport.authenticate('google', { session: false, failureRedirect: `${CORE.CLIENT_URL}/login` }), AuthController.googleCallback);

export default authRouter;