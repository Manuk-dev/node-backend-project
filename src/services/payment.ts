import axios, {AxiosResponse} from "axios";
import {v4 as uuidv4} from 'uuid';

import {CARDCOM_CONFIG} from "../config/environments";
import {CustomError} from '../utils/customError';
import logger from '../utils/logger';
import {prisma} from '../config/db';

import {AUTH_RESPONSE_MSG, PACKAGE_RESPONSE_MSG, PAYMENT_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from '../utils/consts/reponse';

import {COIN_ID, COIN_SYMBOL, LANGUAGE} from "../utils/enum/global";
import {ILowProfileCreate} from "../utils/types/payment";
import {PaymentStatus} from "@prisma/client";
import {QueryParamsITF} from "../utils/types";
import {schedulerService} from "../utils/types/scheduler";

const createCheckoutSession = async (
    userId: string,
    packageId: string,
    language: LANGUAGE = LANGUAGE.HE,
    coin: COIN_SYMBOL = COIN_SYMBOL.ISL
) => {

    try {
        logger.debug('PAYMENT SERVICE: Creating checkout session');

        const packageData = await prisma.package.findUnique({
            where: {id: packageId},
        });

        if (!packageData) {
            return new CustomError(
                PACKAGE_RESPONSE_MSG.PACKAGE_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const user = await prisma.user.findUnique({
            where: {id: userId},
        });

        if (!user) {
            return new CustomError(
                AUTH_RESPONSE_MSG.USER_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const returnValue = uuidv4();

        const response: AxiosResponse<ILowProfileCreate> = await axios.post(`${CARDCOM_CONFIG.CARDCOM_BASE_URL}/LowProfile/Create`, {
            TerminalNumber: CARDCOM_CONFIG.CARDCOM_TERMINAL_NUMBER,
            ApiName: CARDCOM_CONFIG.CARDCOM_API_NAME,
            ReturnValue: returnValue,
            Amount: Number(packageData.price),
            SuccessRedirectUrl: CARDCOM_CONFIG.CARDCOM_SUCCESS_REDIRECT,
            FailedRedirectUrl: CARDCOM_CONFIG.CARDCOM_FAIL_REDIRECT,
            WebHookUrl: CARDCOM_CONFIG.CARDCOM_WEBHOOK_URL,
            Language: language,
            ISOCoinId: COIN_ID[coin],
            ProductName: packageData.name,
            Document: {
                Name: user.name,
                Email: user.email,
                Products: [
                    {
                        ProductID: packageData.id,
                        Description: packageData.name,
                        UnitCost: Number(packageData.price),
                    },
                ],
            },
        });

        if (response.status === 200 && response.data.ResponseCode === 0) {
            const {LowProfileId} = response.data;
            logger.info('PAYMENT SERVICE: Checkout session created successfully');

            const payment = await prisma.payment.create({
                data: {
                    userId: user.id,
                    packageId: packageData.id,
                    amount: packageData.price,
                    lowProfileId: LowProfileId,
                    status: PaymentStatus.pending,
                    returnValue: returnValue,
                    currency: COIN_SYMBOL[coin],
                }
            })

            await schedulerService.schedulePaymentCheck(payment.id)
        } else {
            throw new Error(response.statusText)
        }

        return response.data
    } catch (error) {
        logger.error(`PAYMENT SERVICE: Error creating checkout session: ${error}`);
        return new CustomError(
            PAYMENT_RESPONSE_MSG.CREATE_CHECKOUT_SESSION_ERROR,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const getPaymentHistory = async (userId: string, query: Omit<QueryParamsITF, "search">) => {
    try {
        logger.debug('PAYMENT SERVICE: Getting payment history');

        const {page, limit} = query

        const skip = (page - 1) * limit;

        const paymentHistory = await prisma.payment.findMany({
            where: {
                userId: userId,
            },
            include: {
                package: true,
            },
            skip: skip,
            take: limit,
        })

        const totalCount = await prisma.payment.count({
            where: {
                userId: userId,
            },
        })

        return {
            data: paymentHistory,
            pagination: {
                total: totalCount,
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
                hasMore: (skip + paymentHistory.length) < totalCount,
            }
        }
    } catch (error) {
        logger.error(`PAYMENT SERVICE: Error getting payment history: ${error}`);
        return new CustomError(
            PAYMENT_RESPONSE_MSG.PAYMENT_HISTORY_ERROR,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
}

export const PaymentService = {
    getPaymentHistory,
    createCheckoutSession
};