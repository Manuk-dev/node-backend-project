import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

import { CustomError } from "../utils/customError";
import { sendEmail } from '../utils/nodemailer';
import { prisma } from "../config/db";
import logger from "../utils/logger";

import { createSubscriptionDates } from "../utils/createSubscriptionDates";
import { AUTH_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import { CORE } from '../config/environments';
import { ROLE } from "../utils/enum/global";

import { CreateUserITF } from "../utils/types";

const signup = async (userData: CreateUserITF) => {
    try {
        logger.debug('AUTH SERVICE: Starting to sign up the user...');

        const existingUser = await prisma.user.findUnique({ where: { email: userData.email } });
        if (existingUser) {
            return new CustomError(AUTH_RESPONSE_MSG.EXISTING_USER, RESPONSE_MSG_CODE.BAD_REQUEST, true);
        }

        const hashedPassword = await bcrypt.hash(userData.password, 10);

        const verificationToken = jwt.sign({ email: userData.email }, CORE.VERIFICATION_SECRET || '', {
            expiresIn: '1h',
        });

        await prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    ...userData,
                    password: hashedPassword
                },
            });

            const verificationUrl = `${CORE.CLIENT_URL}/verify-email?token=${verificationToken}`;
            const templatePath = path.join(__dirname, '../templates/emails/verify-email.html');
            let emailContent = fs.readFileSync(templatePath, 'utf8');
            emailContent = emailContent.replace('{{name}}', newUser.name).replace('{{verificationUrl}}', verificationUrl);

            await sendEmail(newUser.email, 'Verify Your Email', 'Please verify your email.', emailContent);
            
            const freePackage = await tx.package.findFirst({
                where: {
                    price: 0,
                }
            })

            if (freePackage) {

                const { startDate, endDate } = createSubscriptionDates(freePackage.interval);

                await tx.subscription.create({
                    data: {
                        startDate,
                        endDate,
                        isActive: true,
                        userId: newUser.id,
                        packageId: freePackage.id,
                        contactLimit: freePackage.contactLimit,
                        documentLimit: freePackage.documentLimit
                    }
                });
            } else {
                logger.warn('AUTH SERVICE: No free package found (price: 0). Skipping free subscription creation.');
            }

            logger.info('AUTH SERVICE: User Signed up successfully')
            return {
                id: newUser.id,
                email: newUser.email,
                name: newUser.name
            }
        })
    } catch (error) {
        console.log(error);
        return new CustomError(AUTH_RESPONSE_MSG.ERROR_SIGNUP, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const verifyEmail = async (token: string) => {
    try {
        logger.debug('AUTH SERVICE: Starting too verify the user...');
        const decodedToken = jwt.verify(token, CORE.VERIFICATION_SECRET || '') as { email: string }

        const user = await prisma.user.findUnique({ where: { email: decodedToken.email } });

        if (!user) {
            return new CustomError(AUTH_RESPONSE_MSG.USER_NOT_FOUND, RESPONSE_MSG_CODE.NOT_FOUND, true);
        }

        await prisma.user.update({
            where: {
                email: user.email
            },
            data: {
                isVerified: true
            }
        });

        logger.info('AUTH SERVICE: User verified successfully.');
        return {
            message: AUTH_RESPONSE_MSG.VERIFY_SUCCESSFUL
        };
    } catch (error) {
        return new CustomError(AUTH_RESPONSE_MSG.ERROR_VERIFY_EMAIL, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const login = async (loginData: { email: string; password: string }) => {
    try {
        logger.debug('AUTH SERVICE: Starting to sign in user...');

        const user = await prisma.user.findUnique({
            where: {
                email: loginData.email
            }
        });

        if (!user) {
            return new CustomError(AUTH_RESPONSE_MSG.USER_NOT_FOUND, RESPONSE_MSG_CODE.NOT_FOUND, true);
        }

        if (!user.isVerified) {
            return new CustomError(AUTH_RESPONSE_MSG.USER_NOT_VERIFIED, RESPONSE_MSG_CODE.BAD_REQUEST, true);
        }

        const isPasswordCorrect = await bcrypt.compare(loginData.password, user.password);

        if (!isPasswordCorrect) {
            return new CustomError(AUTH_RESPONSE_MSG.INCORRECT_PASSWORD, RESPONSE_MSG_CODE.BAD_REQUEST, true);
        }

        const accessToken = jwt.sign(
            { userId: user.id , role: user.isAdmin ? ROLE.ADMIN : ROLE.USER},
            CORE.JWT_SECRET || '',
            { expiresIn: '7d' }
        )

        logger.info('AUTH SERVICE: User signed in successfully')
        return {
            accessToken
        }
    } catch (error) {
        return new CustomError(AUTH_RESPONSE_MSG.ERROR_SIGN_IN, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const googleAuth = async (user: any) => {
    try {
        logger.debug('AUTH SERVICE: Processing Google authentication...');
        
        if (!user) {
            return new CustomError(AUTH_RESPONSE_MSG.USER_NOT_FOUND, RESPONSE_MSG_CODE.NOT_FOUND, true);
        }

        const accessToken = jwt.sign(
            { userId: user.id, role: user.isAdmin ? ROLE.ADMIN : ROLE.USER },
            CORE.JWT_SECRET || '',
            { expiresIn: '7d' }
        );

        logger.info('AUTH SERVICE: Google authentication successful');
        return {
            accessToken,
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            }
        };
    } catch (error) {
        logger.error('AUTH SERVICE: Error in Google authentication', error);
        return new CustomError(AUTH_RESPONSE_MSG.ERROR_SIGN_IN, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
};

export const AuthService = {
    signup,
    verifyEmail,
    login,
    googleAuth
}