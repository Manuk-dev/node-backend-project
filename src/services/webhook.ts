import {PaymentStatus} from "@prisma/client";

import {prisma} from '../config/db';
import logger from '../utils/logger';

import {createSubscriptionDates} from "../utils/createSubscriptionDates";
import {ICardComPaymentEvent} from "../utils/types/payment";

const handleWebhookEvent = async (event: ICardComPaymentEvent) => {
    try {
        logger.debug(`WEBHOOK SERVICE: Processing webhook event...`);

        const {ResponseCode, LowProfileId, ReturnValue} = event

        const payment = await prisma.payment.findFirst({
            where: {
                lowProfileId: LowProfileId,
                returnValue: ReturnValue
            },
            include: {package: true, user: true},
        });

        if (!payment) {
            logger.error(`WEBHOOK SERVICE: Payment not found with lowProfileId: ${LowProfileId} and returnValue: ${ReturnValue}`);
            return;
        }

        if (ResponseCode === 0) {
            await prisma.$transaction(async (tx) => {
                await tx.payment.update({
                    where: {
                        id: payment.id,
                        lowProfileId: LowProfileId
                    },
                    data: {
                        isVerify: true,
                        status: PaymentStatus.succeeded
                    }
                })

                const {package: packageData, user} = payment

                const {documentLimit,contactLimit,interval} = packageData

                const {endDate, startDate} = createSubscriptionDates(interval);

                await tx.subscription.updateMany({
                    where: {
                        userId: payment.userId,
                        isActive: true,
                    },
                    data: {
                        isActive: false,
                    },
                });

                await tx.subscription.create({
                    data: {
                        endDate,
                        startDate,
                        contactLimit,
                        documentLimit,
                        isActive: true,
                        userId: user.id,
                        packageId: packageData.id,
                        lowProfileId: LowProfileId
                    }
                })
            })
        } else {
            await prisma.payment.update({
                where: {
                    id: payment.id,
                    lowProfileId: LowProfileId
                },
                data: {
                    isVerify: true,
                    status: PaymentStatus.failed
                }
            })
        }

        logger.debug(`WEBHOOK SERVICE: Webhook event processed successfully}`);
    } catch (error) {
        logger.error(`WEBHOOK SERVICE: Error processing webhook event: ${error}`);
    }
};

export const WebhookService = {
    handleWebhookEvent,
};