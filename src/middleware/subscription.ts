import {NextFunction, Request, Response} from "express";

import {createSubscriptionDates} from "../utils/createSubscriptionDates";
import {ResponseHandler} from "../utils/responseHandler";
import {CustomError} from "../utils/customError";
import {prisma} from "../config/db";

import {AUTH_RESPONSE_MSG, SUBSCRIPTION_RESPONSE_MSG} from "../utils/consts/responseMsg";

import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";
import logger from "../utils/logger";

import {PackageInterval, Prisma, PrismaClient} from "@prisma/client";
import {DefaultArgs} from "@prisma/client/runtime/library";

type TPrisma =
    PrismaClient
    | Omit<PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">;
type TCheckType = "document" | "contact"

const subscriptionActiveCheck = (type: TCheckType) => async (req: Request, res: Response, next: NextFunction) => {
    try {
        const {user} = req

        let subscription = await prisma.subscription.findFirst({
            where: {
                userId: user.id,
                isActive: true,
            },
            include: {
                package: true
            }
        })

        let newSubscription;

        const updateSubscription = async (prisma: TPrisma, subscriptionId: string, active: boolean = false) => {
            await prisma.subscription.update({
                where: {
                    userId: user.id,
                    id: subscriptionId
                },
                data: {
                    isActive: active
                }
            })

            logger.info(`SUBSCRIPTION MIDDLEWARE: Subscription ID ${subscriptionId} status changed from ACTIVE TO INACTIVE`)
        }

        const giveFreeSubscription = async (prisma: TPrisma) => {
            const {startDate, endDate} = createSubscriptionDates(PackageInterval.month)

            const freePackage = await prisma.package.findFirst({
                where: {
                    price: 0,
                    name: "QuickFree"
                }
            });

            if (!freePackage) {
                return ResponseHandler.sendResponse(
                    res,
                    req,
                    null,
                    RESPONSE_MSG_CODE.BAD_REQUEST,
                    SUBSCRIPTION_RESPONSE_MSG.INACTIVE_SUBSCRIPTION
                );
            }

            newSubscription = await prisma.subscription.create({
                data: {
                    endDate,
                    startDate,
                    userId: user.id,
                    contactLimit: 10,
                    documentLimit: 5,
                    isActive: true,
                    packageId: freePackage.id
                }
            })
        }

        if (!subscription) {
            const lastFreeSubscription = await prisma.subscription.findFirst({
                where: {
                    userId: user.id,
                    package: {
                        name: "QuickFree"
                    }
                },
                orderBy: {
                    endDate: 'desc'
                }
            })

            if (lastFreeSubscription.endDate < new Date()) {
                await giveFreeSubscription(prisma)
            } else {
                if(type === "document" && !lastFreeSubscription.documentLimit) {
                    return ResponseHandler.sendResponse(res, req, null, RESPONSE_MSG_CODE.BAD_REQUEST, SUBSCRIPTION_RESPONSE_MSG.INACTIVE_SUBSCRIPTION)
                }

                if(type === "contact" && !lastFreeSubscription.contactLimit) {
                    return ResponseHandler.sendResponse(res, req, null, RESPONSE_MSG_CODE.BAD_REQUEST, SUBSCRIPTION_RESPONSE_MSG.INACTIVE_SUBSCRIPTION)
                }

                await updateSubscription(prisma,lastFreeSubscription.id,true)

                newSubscription = lastFreeSubscription
            }
        } else {
            const isFreePackage = subscription.package.price === 0 && subscription.package.name === "QuickFree"

            if (isFreePackage && subscription.endDate < new Date()) {
                await prisma.$transaction(async (tx) => {
                    await updateSubscription(tx,subscription.id)
                    await giveFreeSubscription(tx)
                })
            } else {
                if (type === "document" && !subscription.documentLimit) {
                    return ResponseHandler.sendResponse(
                        res,
                        req,
                        null,
                        RESPONSE_MSG_CODE.BAD_REQUEST,
                        SUBSCRIPTION_RESPONSE_MSG.DOCUMENT_LIMIT_REACHED
                    );
                }
                if (type === "contact" && !subscription.contactLimit) {
                    return ResponseHandler.sendResponse(
                        res,
                        req,
                        null,
                        RESPONSE_MSG_CODE.BAD_REQUEST,
                        SUBSCRIPTION_RESPONSE_MSG.CONTACT_LIMIT_REACHED
                    );
                }

                if (!subscription.documentLimit && !subscription.contactLimit) {
                    await updateSubscription(prisma,subscription.id)
                    return ResponseHandler.sendResponse(res, req, null, RESPONSE_MSG_CODE.BAD_REQUEST, SUBSCRIPTION_RESPONSE_MSG.CONTACT_DOCUMENT_LIMIT_REACHED)
                }

                if (subscription.endDate < new Date()) {
                    await updateSubscription(prisma,subscription.id)
                }
            }
        }

        req.subscription = newSubscription ?? subscription

        next();
    } catch (error) {
        console.log(error);
        return ResponseHandler.sendResponse(
            res,
            req,
            new CustomError(AUTH_RESPONSE_MSG.UNAUTHORIZED, RESPONSE_MSG_CODE.BAD_REQUEST, true),
            0,
            ''
        );
    }
}

export const Subscription = {
    subscriptionActiveCheck
};