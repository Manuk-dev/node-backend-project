import { createObjectCsvStringifier } from "csv-writer";

import {Subscription, User} from "@prisma/client";

import { CLIENT_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import { setProgress } from '../utils/progressStore';
import { CustomError } from "../utils/customError";
import { downloadFromS3 } from "../utils/s3Utils";
import { parseCSV } from "../utils/parseCsv";
import { prisma } from "../config/db";
import logger from "../utils/logger";

import { QueryParamsITF, ClientFilterITF } from "../utils/types";
import { CreateClientITF } from "../utils/types";

const createClient = async (clientData: CreateClientITF, user: User, subscription: Subscription) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to create client...');
        const existingClient = await prisma.client.findFirst({
            where: {
                AND: [
                    {
                        OR: [
                            { email: clientData.email },
                            { whatsApp: clientData.whatsApp }
                        ]
                    },
                    {
                        userId: user.id
                    }
                ]
            }
        })

        if (existingClient) {
            return new CustomError(CLIENT_RESPONSE_MSG.EXISTING_CLIENT, RESPONSE_MSG_CODE.BAD_REQUEST, true);
        }

        await prisma.$transaction(async (tx) => {
            const newClient = await tx.client.create({
                data: {
                    ...clientData,
                    isSaved: true,
                    userId: user.id
                }
            });

            await tx.subscription.update({
                where: {
                    id: subscription.id,
                    userId: user.id,
                },
                data: {
                    contactLimit: subscription.contactLimit - 1
                }
            })

            logger.info('CLIENT SERVICE: Client created successfully');

            return newClient;
        })
    } catch (error) {
        return new CustomError(CLIENT_RESPONSE_MSG.CREATE_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const getClients = async (userId: string, query: QueryParamsITF) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to get the clients...');

        const { page, limit, search } = query

        const skip = (page - 1) * limit;

        const where: any = {
            userId,
            ...(search && {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { whatsApp: { contains: search, mode: 'insensitive' } }
                ]
            })
        }

        const totalCount = await prisma.client.count({ where });

        const clients = await prisma.client.findMany({
            where,
            take: limit,
            skip
        })

        logger.info('CLIENT SERVICE: Clients retrieved successfully');
        return {
            clients,
            pagination : {
                total: totalCount,
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
                hasMore: skip + clients.length < totalCount,
            }
        };
    } catch (error) {
        return new CustomError(CLIENT_RESPONSE_MSG.GET_CLIENTS_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

export const createBatchClients = async (
  users: Express.Multer.File,
  userId: string,
  jobId: string,
  subscription: Subscription,
) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to create clients...');

        const parsedClients = await parseCSV<CreateClientITF>(users.buffer);

        if(subscription.contactLimit < parsedClients.length) {
            return new CustomError(
                `You currently have ${parsedClients.length} clients. Your subscription allows up to ${subscription.contactLimit} clients.`,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        setProgress(jobId, 0, parsedClients.length);

        const resultClients: (CreateClientITF & { imported: boolean })[] = [];

        for (let i = 0; i < parsedClients.length; i++) {
            const client = parsedClients[i];
            const { email, whatsApp } = client;

            if (!email && !whatsApp) {
                resultClients.push({ ...client, imported: false });
                setProgress(jobId, i + 1, parsedClients.length);
                continue;
            }

            const existingClient = await prisma.client.findFirst({
                where: {
                    userId,
                    OR: [
                        email ? { email } : undefined,
                        whatsApp ? { whatsApp } : undefined,
                    ].filter(Boolean),
                },
            });

            if (existingClient) {
                resultClients.push({ ...client, imported: false });
                setProgress(jobId, i + 1, parsedClients.length);
                continue;
            }

            await prisma.$transaction(async (tx) => {

                await tx.client.create({
                    data: {
                        ...client,
                        userId,
                    },
                });

                const availableSubscription = await tx.subscription.findFirst({
                        where: {
                            id: subscription.id,
                            userId: userId,
                        }
                    }
                )

                await tx.subscription.update({
                    where: {id: subscription.id},
                    data: {
                        contactLimit: availableSubscription.contactLimit - 1
                    }
                })

                resultClients.push({ ...client, imported: true });
                setProgress(jobId, i + 1, parsedClients.length);
            })
        }

        const csvStringifier = createObjectCsvStringifier({
            header: [
                { id: 'name', title: 'name' },
                { id: 'email', title: 'email' },
                { id: 'whatsApp', title: 'whatsApp' },
                { id: 'imported', title: 'imported' },
            ],
        });

        const csvOutput =
            csvStringifier.getHeaderString() +
            csvStringifier.stringifyRecords(resultClients);

        logger.info('CLIENT SERVICE: Clients processed successfully');

        return csvOutput;
    } catch (error) {
        return new CustomError(
            CLIENT_RESPONSE_MSG.CREATE_BATCH_CLIENTS_ERROR,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true,
            error
        );
    }
};

const deleteClient = async (userId: string, clientId: string) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to delete the client...');

        const client = await prisma.client.findFirst({
            where: {
                id: clientId,
                userId
            }
        })

        if (!client) {
            return new CustomError(
                CLIENT_RESPONSE_MSG.CLIENT_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const deletedClient = await prisma.client.delete({
            where: {
                id: clientId
            }
        })

        logger.info('CLIENT SERVICE: Client deleted successfully');

        return deletedClient;
    } catch (error) {
        return new CustomError(CLIENT_RESPONSE_MSG.DELETE_CLIENT_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const editClient = async (userId: string, clientId: string, clientData: CreateClientITF) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to update the client...');

        const client = await prisma.client.findFirst({
            where: {
                id: clientId,
                userId
            }
        })

        if (!client) {
            return new CustomError(
                CLIENT_RESPONSE_MSG.CLIENT_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const existingClient = await prisma.client.findFirst({
            where: {
                AND: [
                    {
                        OR: [
                            { email: clientData.email },
                            { whatsApp: clientData.whatsApp }
                        ]
                    },
                    {
                        NOT: [
                            { id: clientId }
                        ]
                    }
                ]
            }
        })

        if (existingClient) {
            return new CustomError(CLIENT_RESPONSE_MSG.EXISTING_CLIENT, RESPONSE_MSG_CODE.BAD_REQUEST, true);
        }

        const editClient = await prisma.client.update({
            where: {
                id: clientId
            },
            data: {
                ...clientData
            }
        })

        logger.info('CLIENT SERVICE: Client edited successfully');

        return editClient;
    } catch (error) {
        return new CustomError(CLIENT_RESPONSE_MSG.EDIT_CLIENT_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const getClientsByTypeAndName = async (userId: string, filter: ClientFilterITF) => {
    try {
        logger.debug('CLIENT SERVICE: Starting to get clients by type and name...');

        const { type, value, page = 1, limit = 10 } = filter;
        const skip = (page - 1) * limit;

        const where: any = {
            userId,
        };

        if (type && value) {
            if (type === 'whatsApp') {
                where.OR = [
                    { whatsApp: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } },
                    { name: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } }
                ];
                where.whatsApp = { not: null };
            } else if (type === 'email') {
                where.OR = [
                    { email: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } },
                    { name: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } }
                ];
                where.email = { not: null };
            }
        } else if (type) {
            if (type === 'whatsApp') {
                where.whatsApp = { not: null };
            } else if (type === 'email') {
                where.email = { not: null };
            }
        } else if (value) {
            where.OR = [
                { name: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } },
                { email: { contains: value.toLocaleLowerCase(), mode: 'insensitive' } },
            ];
        }

        const totalCount = await prisma.client.count({ where });

        const clients = await prisma.client.findMany({
            where,
            take: limit,
            skip,
            orderBy: {
                name: 'asc'
            }
        });

        logger.info('CLIENT SERVICE: Clients by type and name retrieved successfully');
        return {
            data: clients,
            pagination: {
                total: totalCount,
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
                hasMore: (skip + clients.length) < totalCount,
            }
        };
    } catch (error) {
        return new CustomError(CLIENT_RESPONSE_MSG.GET_CLIENTS_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const downloadBatchClientsTemplate = async () => {
    try {
        logger.debug('CLIENT SERVICE: Starting to download batch clients template...');

        const templateKey = 'batch-clients.csv';
        const templateBuffer = await downloadFromS3(templateKey);

        logger.info('CLIENT SERVICE: Batch clients template downloaded successfully');
        return templateBuffer;
    } catch (error) {
        return new CustomError(
            CLIENT_RESPONSE_MSG.DOWNLOAD_TEMPLATE_ERROR,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true,
            error
        );
    }
}

export const ClientService = {
    editClient,
    getClients,
    createClient,
    deleteClient,
    createBatchClients,
    getClientsByTypeAndName,
    downloadBatchClientsTemplate
}