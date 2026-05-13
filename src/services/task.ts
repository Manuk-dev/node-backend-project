import {PDFDocument, rgb, StandardFonts} from 'pdf-lib';
import {Subscription, TrackStatus} from "@prisma/client";
import {createObjectCsvStringifier} from "csv-writer";

import {extractS3KeyFromUrl, getSignedUrl, uploadToS3} from "../utils/s3Utils";
import {emitNotification} from '../utils/socket/socketNotification';
import {schedulerService} from "../utils/types/scheduler";
import {setProgress} from "../utils/progressStore";
import {NotificationService} from "./notification";
import {downloadFromS3} from '../utils/s3Utils';
import {CustomError} from "../utils/customError";
import {parseCSV} from "../utils/parseCsv";
import logger from "../utils/logger";
import {prisma} from "../config/db";

import {TASK_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from "../utils/consts/reponse";

import {CreateTaskRequestITF} from "../utils/types";
import {CreateClientITF} from "../utils/types";

const createTask = async (
    userId: string,
    file: Express.Multer.File,
    taskData: CreateTaskRequestITF,
    subscription: Subscription
) => {
    try {
        logger.debug(`TASK SERVICE: Starting task creation for user ${userId}`);

        const user = await prisma.user.findUnique({
            where: {id: userId},
        });

        if (!user) {
            return new CustomError(
                "User not found",
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const clientIds = [
            ...new Set(taskData.fields.map((field) => field.receiverId)),
        ];

        const clients = await prisma.client.findMany({
            where: {
                id: {in: clientIds},
                userId: userId,
            },
        });

        let sentTime: Date | null = null;
        if (taskData.sentTime) {
            sentTime = new Date(taskData.sentTime);

            if (isNaN(sentTime.getTime())) {
                return new CustomError(
                    "Invalid sentTime format. Please use ISO date format (e.g., 2025-07-13T16:50:00.000Z)",
                    RESPONSE_MSG_CODE.BAD_REQUEST,
                    true
                );
            }

            const now = new Date();
            if (sentTime < now) {
                return new CustomError(
                    `Sent time must be in the future. Current time: ${now.toISOString()}, Provided time: ${sentTime.toISOString()}`,
                    RESPONSE_MSG_CODE.BAD_REQUEST,
                    true
                );
            }

            logger.info(
                `TASK SERVICE: Validated sentTime ${sentTime.toISOString()} for task scheduling`
            );
        }

        if (clients.length !== clientIds.length) {
            return new CustomError(
                "One or more clients not found or do not belong to the user",
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const fileKey = `tasks/${userId}/${Date.now()}-${file.originalname}`;
        const fileUrl = await uploadToS3(file.buffer, fileKey, file.mimetype);

        await prisma.$transaction(async (tx) => {
            const fileRecord = await tx.file.create({
                data: {
                    path: fileUrl,
                    name: file.originalname,
                },
            });

            const initialStatus: TrackStatus = sentTime
                ? TrackStatus.scheduled
                : TrackStatus.sent;

            const task = await tx.task.create({
                data: {
                    fileId: fileRecord.id,
                    sentTime: sentTime,
                },
            });

            const fieldPromises = taskData.fields.map((field) =>
                tx.field.create({
                    data: {
                        label: field.label,
                        type: field.type,
                        x: field.x,
                        y: field.y,
                        width: field.width,
                        height: field.height,
                        receiverId: field.receiverId,
                        taskId: task.id,
                        sendType: field.sendType,
                        page: field.page,
                    },
                })
            );

            await Promise.all(fieldPromises);

            const trackPromises = clientIds.map((clientId) =>
                tx.track.create({
                    data: {
                        status: initialStatus,
                        taskId: task.id,
                        fromId: userId,
                        toId: clientId,
                        statusTimes: {
                            create: {
                                status: initialStatus,
                                time: new Date(),
                            },
                        },
                    },
                })
            );

            await Promise.all(trackPromises);

            await tx.subscription.update({
                where: {
                    id: subscription.id,
                    userId: user.id
                },
                data: {
                    documentLimit: subscription.documentLimit - 1
                }
            })

            if (sentTime) {
                logger.info(
                    `TASK SERVICE: Scheduling Gmail notification for task ${task.id} at ${sentTime.toISOString()}`
                );
                await schedulerService.scheduleTask(task.id, sentTime, userId);
                logger.info(
                    `TASK SERVICE: Task ${task.id} scheduled successfully for Gmail notification`
                );
            } else {
                logger.info(
                    `TASK SERVICE: Sending immediate Gmail notifications for task ${task.id}`
                );
                try {
                    await NotificationService.sendTaskNotifications({
                        taskId: task.id,
                        clientIds: clientIds,
                        senderEmail: user.email,
                        senderName: `${user.name} ${user.surname}`,
                        fields: taskData.fields,
                    });
                    logger.info(
                        `TASK SERVICE: Immediate Gmail notifications sent successfully for TASK ${task.id}`
                    );
                } catch (notificationError) {
                    logger.error(
                        `TASK SERVICE: Failed to send immediate Gmail notifications: ${notificationError}`
                    );
                }
            }

            logger.debug(`TASK SERVICE: Task created successfully with ID ${task.id}`);
            return task;
        })
    } catch (error) {
        logger.error(
            `TASK SERVICE: Error creating task: ${JSON.stringify(error, null, 2)}`
        );
        return new CustomError(
            error instanceof CustomError
                ? error.message
                : TASK_RESPONSE_MSG.FAILED_TO_CREATE_TASK,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const getTaskById = async (taskId: string, userId: string) => {
    try {
        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                tracks: {
                    some: {
                        fromId: userId,
                    },
                },
            },
            include: {
                file: true,
                fields: {
                    include: {
                        receiver: true,
                    },
                },
                tracks: {
                    include: {
                        to: true,
                        statusTimes: {
                            orderBy: {time: "desc"},
                            take: 1,
                        },
                    },
                },
            },
        });

        if (!task) {
            return new CustomError(
                "Task not found",
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        if (task.file) {
            try {
                const s3Key = extractS3KeyFromUrl(task.file.path);
                const presignedUrl = await getSignedUrl(s3Key);
                task.file.path = presignedUrl;
            } catch (error) {
                logger.error(`TASK SERVICE: Error generating presigned URL for file: ${error}`);
            }
        }

        return task;
    } catch (error) {
        logger.error(`TASK SERVICE: Error getting task: ${error}`);
        return new CustomError(
            "Failed to get task",
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const fillFields = async ({
                              taskId,
                              clientId,
                              fields,
                          }: {
    taskId: string;
    clientId: string;
    fields: Array<{ fieldId: string; value: string }>;
}) => {
    try {
        logger.debug(
            `TASK SERVICE: Filling fields for task ${taskId} and client ${clientId}`
        );
        const fieldIds = fields.map((f) => f.fieldId);
        const dbFields = await prisma.field.findMany({
            where: {
                id: {in: fieldIds},
                taskId,
                receiverId: clientId,
            },
        });

        const updates = await Promise.all(
            fields.map(async ({fieldId, value}) => {
                const field = dbFields.find((f) => f.id === fieldId);
                if (!field) return null;
                try {
                    return await prisma.field.update({
                        where: {id: fieldId},
                        data: {value},
                    });
                } catch (err) {
                    return null;
                }
            })
        );

        const updatedCount = updates.filter(Boolean).length;
        const notFound = fields
            .filter(({fieldId}) => !dbFields.find((f) => f.id === fieldId))
            .map((f) => f.fieldId);

        if (updatedCount > 0) {
            const allClientFields = await prisma.field.findMany({
                where: {
                    taskId,
                    receiverId: clientId,
                },
            });

            const allFieldsFilled = allClientFields.every(
                (field) => field.value !== null
            );

            if (allFieldsFilled) {
                const track = await prisma.track.findFirst({
                    where: {
                        taskId,
                        toId: clientId,
                    },
                });

                if (track) {
                    await prisma.track.update({
                        where: {id: track.id},
                        data: {status: TrackStatus.signed},
                    });

                    await prisma.trackStatusTime.create({
                        data: {
                            trackId: track.id,
                            status: TrackStatus.signed,
                            time: new Date(),
                        },
                    });

                    logger.info(
                        `TASK SERVICE: Track ${track.id} updated to signed status for client ${clientId}`
                    );
                }

                const allTracks = await prisma.track.findMany({
                    where: {taskId},
                });
                const allSigned = allTracks.every((t) => t.status === TrackStatus.signed);
                if (allSigned && allTracks.length > 0) {
                    const task = await prisma.task.findUnique({
                        where: {id: taskId},
                        include: {
                            file: true,
                            tracks: {include: {from: true}}
                        },
                    });
                    if (task && task.tracks.length > 0) {
                        const ownerId = task.tracks[0].fromId;
                        const notification = await prisma.notification.create({
                            data: {
                                userId: ownerId,
                                taskId: taskId,
                                message: 'All recipients have signed the document for your task.',
                            },
                        });
                        logger.info(`TASK SERVICE: Notification created for user ${ownerId} for task ${taskId}`);

                        const {id, ...rest} = task
                        emitNotification(ownerId, {...notification, ...rest});
                    }
                }
            }
        }

        return {
            updated: updatedCount,
            notFound,
            total: fields.length,
        };
    } catch (error) {
        logger.error(
            `TASK SERVICE: Error filling fields: ${JSON.stringify(error, null, 2)}`
        );
        return new CustomError(
            error instanceof CustomError ? error.message : "Failed to fill fields",
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const getFillInfo = async ({
                               taskId,
                               clientId,
                           }: {
    taskId: string;
    clientId: string;
}) => {
    try {
        logger.debug(
            `TASK SERVICE: Getting fill info for task ${taskId} and client ${clientId}`
        );

        const task = await prisma.task.findUnique({
            where: {id: taskId},
            include: {
                file: true,
                fields: true,
                tracks: {
                    where: {
                        toId: clientId,
                    },
                    include: {
                        from: true,
                        statusTimes: {
                            orderBy: {time: "desc"},
                            take: 1,
                        },
                    },
                },
            },
        });

        if (!task) {
            return new CustomError(
                TASK_RESPONSE_MSG.TASK_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const track = task.tracks[0];
        if (!track) {
            return new CustomError(
                TASK_RESPONSE_MSG.TRACK_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const currentStatus = track.status;
        if (
            currentStatus !== TrackStatus.viewed &&
            currentStatus !== TrackStatus.signed &&
            currentStatus !== TrackStatus.canceled
        ) {
            await prisma.track.update({
                where: {id: track.id},
                data: {status: TrackStatus.viewed},
            });

            await prisma.trackStatusTime.create({
                data: {
                    trackId: track.id,
                    status: TrackStatus.viewed,
                    time: new Date(),
                },
            });

            logger.info(
                `TASK SERVICE: Track ${track.id} status updated to viewed for client ${clientId}`
            );
        }

        const fields = task.fields.filter((f) => f.receiverId === clientId);

        const allFieldsSigned = fields.every((field) => field.value && field.value.trim() !== '');
        if (allFieldsSigned) {
            logger.warn(`TASK SERVICE: All fields already signed for task ${taskId} and client ${clientId}`);
            return new CustomError(
                'All fields are already signed. This document has been completed.',
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const sender = track.from
            ? {
                name: track.from.name,
                email: track.from.email,
            }
            : null;

        const filePath = await getSignedUrl(extractS3KeyFromUrl(task.file.path));

        return {
            task: {
                id: task.id,
                name: task.file?.name,
                file: filePath
                    ? {id: task.file.id, name: task.file.name, path: filePath}
                    : null,
                sentTime: task.sentTime,
            },
            fields,
            sender,
        };
    } catch (error) {
        logger.error(
            `TASK SERVICE: Error getting fill info: ${JSON.stringify(error, null, 2)}`
        );
        return new CustomError(
            error instanceof CustomError ? error.message : "Failed to get fill info",
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const sendReminder = async ({
                                taskId,
                                userId,
                            }: {
    taskId: string;
    userId: string;
}) => {
    try {
        logger.debug(
            `TASK SERVICE: Sending reminder for task ${taskId} by user ${userId}`
        );

        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                tracks: {
                    some: {
                        fromId: userId,
                    },
                },
            },
            include: {
                file: true,
                fields: {
                    include: {
                        receiver: true,
                    },
                },
                tracks: {
                    include: {
                        from: true,
                        to: true,
                    },
                },
            },
        });

        if (!task) {
            return new CustomError(
                TASK_RESPONSE_MSG.TASK_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const unsignedTracks = task.tracks.filter(
            (track) => track.status !== TrackStatus.signed
        );

        if (unsignedTracks.length === 0) {
            return new CustomError(
                TASK_RESPONSE_MSG.TASK_ALREADY_COMPLETED,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const sender = task.tracks[0]?.from;
        if (!sender) {
            return new CustomError(
                TASK_RESPONSE_MSG.SENDER_NOT_FOUND,
                RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
                true
            );
        }

        const clientIds = unsignedTracks.map((track) => track.toId);
        const fieldsByClient = (clientId: string) => task.fields.filter(f => f.receiverId === clientId);

        await Promise.all(unsignedTracks.map(async (track) => {
            const clientFields = fieldsByClient(track.toId);
            if (clientFields.length > 0) {
                await NotificationService.sendTaskNotifications({
                    taskId: task.id,
                    clientIds: [track.toId],
                    senderEmail: sender.email,
                    senderName: `${sender.name} ${sender.surname}`,
                    fields: clientFields,
                });
            }
        }));

        logger.info(
            `TASK SERVICE: Reminders sent successfully for task ${taskId} to unsigned clients`
        );
        return {success: true, clientIds, taskId, message: TASK_RESPONSE_MSG.REMINDER_SENT_SUCCESSFULLY};
    } catch (error) {
        logger.error(
            `TASK SERVICE: Error sending reminder: ${JSON.stringify(error, null, 2)}`
        );
        return new CustomError(
            TASK_RESPONSE_MSG.ERROR_SENDING_REMINDER,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const cancelTask = async ({
                              taskId,
                              userId,
                          }: {
    taskId: string;
    userId: string;
}) => {
    try {
        logger.debug(
            `TASK SERVICE: Canceling task ${taskId} by user ${userId}`
        );

        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                tracks: {
                    some: {
                        fromId: userId,
                    },
                },
            },
            include: {
                tracks: true,
            },
        });

        if (!task) {
            return new CustomError(
                TASK_RESPONSE_MSG.TASK_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        if (task.tracks.length === 0) {
            return new CustomError(
                TASK_RESPONSE_MSG.CLIENT_NOT_ASSOCIATED_WITH_TASK,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const allSigned = task.tracks.every((track) => track.status === TrackStatus.signed);
        if (allSigned) {
            return new CustomError(
                TASK_RESPONSE_MSG.TASK_ALREADY_COMPLETED,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const tracksToCancel = task.tracks.filter(
            (track) => track.status !== TrackStatus.signed && track.status !== TrackStatus.canceled
        );

        await Promise.all(tracksToCancel.map(async (track) => {
            await prisma.track.update({
                where: {id: track.id},
                data: {status: TrackStatus.canceled},
            });
            await prisma.trackStatusTime.create({
                data: {
                    trackId: track.id,
                    status: TrackStatus.canceled,
                    time: new Date(),
                },
            });
        }));

        logger.info(
            `TASK SERVICE: Task ${taskId} canceled for all unsigned tracks`
        );
        return {
            success: true,
            canceledTrackIds: tracksToCancel.map(t => t.id),
            taskId,
            message: TASK_RESPONSE_MSG.TASK_CANCELED_SUCCESSFULLY
        };
    } catch (error) {
        logger.error(
            `TASK SERVICE: Error canceling task: ${JSON.stringify(error, null, 2)}`
        );
        return new CustomError(
            TASK_RESPONSE_MSG.ERROR_CANCELING_TASK,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const getTasksWithTracks = async ({
                                      userId,
                                      page = 1,
                                      limit = 10,
                                      status,
                                      search,
                                      from,
                                      to,
                                  }: {
    userId: string;
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    from?: number;
    to?: number;
}) => {
    try {
        logger.debug(
            `TASK SERVICE: Getting tasks with tracks for user ${userId} with filters: page=${page}, limit=${limit}, status=${status}, search=${search}, from=${from}, to=${to}`
        );

        const skip = (page - 1) * limit;

        const taskWhere: any = {
            tracks: {
                some: {
                    fromId: userId,
                },
            },
        };
        if (search) {
            taskWhere.OR = [
                {file: {name: {contains: search, mode: 'insensitive'}}},
            ];
        }
        if (from || to) {
            taskWhere.createdAt = {};
            if (from) taskWhere.createdAt.gte = new Date(from);
            if (to) taskWhere.createdAt.lte = new Date(to);
        }

        const tasks = await prisma.task.findMany({
            where: taskWhere,
            include: {
                file: true,
                tracks: {
                    where: status ? {status: TrackStatus[status as keyof typeof TrackStatus]} : undefined,
                    include: {
                        to: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                whatsApp: true,
                            },
                        },
                        statusTimes: {
                            orderBy: {time: 'desc'},
                            select: {
                                status: true,
                                time: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                id: 'desc',
            },
            skip,
            take: limit,
        });

        const totalCount = await prisma.task.count({where: taskWhere});

        const processedTasks = tasks.map((task) => {
            const processedTracks = task.tracks.map((track) => {
                const activity = [
                    {
                        status: 'DocumentCreated',
                        icon: 'Done',
                        step: 1,
                        doneAt:
                            track.statusTimes.find((st) => st.status === TrackStatus.scheduled)?.time ||
                            track.statusTimes.find((st) => st.status === 'sent')?.time ||
                            null,
                    },
                    {
                        status: 'DocumentSent',
                        icon: 'DocumentExport',
                        step: 2,
                        doneAt: track.statusTimes.find((st) => st.status === 'sent')?.time || null,
                    },
                    {
                        status: 'ViewedRecipient',
                        icon: 'EyeCheck',
                        step: 3,
                        doneAt: track.statusTimes.find((st) => st.status === 'viewed')?.time || null,
                    },
                    {
                        status: 'SignedRecipient',
                        icon: 'Pen',
                        step: 4,
                        doneAt: track.statusTimes.find((st) => st.status === 'signed')?.time || null,
                    },
                    {
                        status: 'DocumentCompleted',
                        icon: 'DocumentCheck',
                        step: 5,
                        doneAt: track.statusTimes.find((st) => st.status === 'signed')?.time || null,
                    },
                ];
                return {
                    id: track.id,
                    status: track.status,
                    client: track.to,
                    activity,
                    createdAt: track.createdAt,
                };
            });
            return {
                id: task.id,
                fileName: task.file.name,
                createdAt: task.createdAt,
                tracks: processedTracks,
            };
        });

        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPreviousPage = page > 1;

        logger.info(`TASK SERVICE: Retrieved ${tasks.length} tasks with tracks for user ${userId}`);
        return {
            tasks: processedTasks.filter(task => task.tracks.length),
            pagination: {
                currentPage: page,
                totalPages,
                totalCount,
                hasNextPage,
                hasPreviousPage,
                limit,
            },
        };
    } catch (error) {
        logger.error(`TASK SERVICE: Error getting tasks with tracks: ${JSON.stringify(error, null, 2)}`);
        return new CustomError(
            error instanceof CustomError ? error.message : 'Failed to get tasks with tracks',
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const createBulkTasks = async (
    user: { id: string; email: string; name: string; surname: string },
    templateId: string,
    clientsFile: Express.Multer.File,
    jobId: string,
    subscription: Subscription,
) => {
    try {
        logger.debug(
            `TASK SERVICE: Starting bulk task creation for user ${user.id} with template ${templateId}`
        );

        const template = await prisma.template.findUnique({
            where: {id: templateId},
            include: {
                file: true,
                fields: true,
            },
        });

        if (!template) {
            return new CustomError(
                TASK_RESPONSE_MSG.TEMPLATE_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const parsedClients = await parseCSV<CreateClientITF>(clientsFile.buffer);

        if (parsedClients.length === 0) {
            return new CustomError(
                TASK_RESPONSE_MSG.NO_CLIENTS_FOUND,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        setProgress(jobId, 0, parsedClients.length);

        const resultTasks: {
            client: CreateClientITF;
            sent: boolean;
            error?: string;
        }[] = [];

        if (subscription.documentLimit < parsedClients.length) {
            return new CustomError(
                `You currently have ${parsedClients.length} tasks. Your subscription allows up to ${subscription.documentLimit} tasks.`,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        for (let i = 0; i < parsedClients.length; i++) {
            const client = parsedClients[i];
            const {email, whatsApp} = client;

            let sent = false;
            let error = '';

            try {
                if (!email && !whatsApp) {
                    error = TASK_RESPONSE_MSG.CLIENT_MISSING_CONTACT;
                    resultTasks.push({client, sent, error});
                    setProgress(jobId, i + 1, parsedClients.length);
                    continue;
                }

                await prisma.$transaction(async (tx) => {
                    let existingClient = await tx.client.findFirst({
                        where: {
                            ...(email && {email}),
                            ...(!email && whatsApp && {whatsApp}),
                            userId: user.id,
                        },
                    });

                    if (!existingClient) {
                        existingClient = await tx.client.create({
                            data: {
                                ...client,
                                isSaved: false,
                                userId: user.id,
                            },
                        });
                    }

                    const fileRecord = await tx.file.create({
                        data: {
                            path: template.file.path,
                            name: template.file.name,
                        },
                    });

                    const task = await tx.task.create({
                        data: {
                            fileId: fileRecord.id,
                            sentTime: null,
                        },
                    });

                    await tx.field.createMany({
                        data: template.fields.map((field) => ({
                            label: field.label,
                            type: field.type,
                            x: field.x,
                            y: field.y,
                            width: field.width,
                            height: field.height,
                            receiverId: existingClient.id,
                            taskId: task.id,
                            sendType: field.sendType,
                            page: field.page,
                        })),
                    });

                    const track = await tx.track.create({
                        data: {
                            status: TrackStatus.sent,
                            taskId: task.id,
                            fromId: user.id,
                            toId: existingClient.id,
                        },
                    });

                    await tx.trackStatusTime.create({
                        data: {
                            status: TrackStatus.sent,
                            time: new Date(),
                            trackId: track.id,
                        },
                    });

                    const availableSubscription = await tx.subscription.findFirst({
                        where: {
                            id: subscription.id,
                            userId: user.id,
                        }
                    })

                    await tx.subscription.update({
                        where: {
                            id: subscription.id,
                            userId: user.id,
                        },
                        data: {
                            documentLimit: availableSubscription.documentLimit - 1
                        }
                    })

                    try {
                        await NotificationService.sendTaskNotifications({
                            taskId: task.id,
                            clientIds: [existingClient.id],
                            senderEmail: user.email,
                            senderName: `${user.name} ${user.surname}`,
                            fields: template.fields,
                        });
                        sent = true;
                    } catch (notificationError) {
                        logger.error(
                            `TASK SERVICE: Failed to send notification for task ${task.id}: ${notificationError}`
                        );
                        error = 'Notification failed';
                    }
                    resultTasks.push({client, sent, error});
                })
            } catch (err) {
                logger.error(
                    `TASK SERVICE: Error creating task for client ${client.name}: ${err}`
                );
                error = TASK_RESPONSE_MSG.FAILED_TO_CREATE_TASK;
                resultTasks.push({client, sent, error});
            }

            setProgress(jobId, i + 1, parsedClients.length);
        }

        const csvStringifier = createObjectCsvStringifier({
            header: [
                {id: 'name', title: 'name'},
                {id: 'email', title: 'email'},
                {id: 'whatsApp', title: 'whatsApp'},
                {id: 'sent', title: 'sent'},
            ],
        });

        const csvRecords = resultTasks.map(r => ({
            name: r.client.name,
            email: r.client.email,
            whatsApp: r.client.whatsApp,
            sent: r.sent ? 'true' : 'false',
        }));

        const csvOutput =
            csvStringifier.getHeaderString() +
            csvStringifier.stringifyRecords(csvRecords);

        logger.info(
            `TASK SERVICE: Bulk task creation completed. Created ${resultTasks.filter((r) => r.sent).length} tasks out of ${parsedClients.length} clients`
        );

        return csvOutput;
    } catch (error) {
        logger.error(`TASK SERVICE: Error in bulk task creation: ${error}`);
        return new CustomError(
            TASK_RESPONSE_MSG.FAILED_TO_CREATE_BULK_TASKS,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

const generateFilledPdf = async (taskId: string, userId: string) => {
    try {
        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                tracks: {some: {fromId: userId}},
            },
            include: {
                file: true,
                fields: true,
            },
        });

        if (!task || !task.file) {
            return new CustomError('Task or file not found', RESPONSE_MSG_CODE.NOT_FOUND, true);
        }

        const unsignedFields = task.fields.filter(field => !field.value || field.value.trim() === '');
        if (unsignedFields.length > 0) {
            logger.warn(`TASK SERVICE: Cannot generate filled PDF for task ${taskId} - ${unsignedFields.length} fields are not signed`);
            return new CustomError(
                TASK_RESPONSE_MSG.DOCUMENT_NOT_SIGNED,
                RESPONSE_MSG_CODE.BAD_REQUEST,
                true
            );
        }

        const s3Key = extractS3KeyFromUrl(task.file.path);
        logger.debug(`TASK SERVICE: Extracted S3 key: ${s3Key}`);
        const pdfBuffer = await downloadFromS3(s3Key);
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const pages = pdfDoc.getPages();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

        for (const field of task.fields) {
            if (field.value) {
                const {page: pageNumber, x, y, width, height, type, value} = field;

                if (pageNumber > 0 && pageNumber <= pages.length) {
                    const page = pages[pageNumber - 1];
                    const {width: pageWidth, height: pageHeight} = page.getSize();

                    const adjustedX = x * pageWidth
                    const adjustedY = pageHeight - y * pageHeight - height * pageHeight
                    const adjustedSize = Math.min(height * pageHeight, 12)

                    if (type === 'signature' && value) {
                        try {
                            const signatureImageBytes = await fetch(value).then((res) =>
                                res.arrayBuffer()
                            );
                            const signatureImage = await pdfDoc.embedPng(signatureImageBytes);

                            page.drawImage(signatureImage, {
                                x: adjustedX,
                                y: adjustedY,
                                width: width * pageWidth,
                                height: height * pageHeight,
                            });
                        } catch (imageError) {
                            logger.error(`TASK SERVICE: Error embedding signature image: ${imageError}`);

                            page.drawText("SIGNATURE", {
                                x: adjustedX,
                                y: adjustedY,
                                size: adjustedSize,
                                font,
                                color: rgb(0, 0, 0),
                            });
                        }
                    } else if (type === 'checkbox') {
                        const isChecked = field.value && field.value.toLowerCase() === 'true';

                        const MIN_CHECKBOX_SIZE = 10;
                        const checkboxSize = Math.max(
                            Math.min(width * pageWidth, height * pageHeight) * 0.6,
                            MIN_CHECKBOX_SIZE
                        );

                        const centerX = x * pageWidth + (width * pageWidth - checkboxSize) / 2;
                        const centerY = pageHeight - y * pageHeight - (height * pageHeight - checkboxSize) / 2;

                        page.drawRectangle({
                            x: centerX,
                            y: centerY,
                            width: checkboxSize,
                            height: checkboxSize,
                            borderWidth: 1.5,
                            borderColor: rgb(0.4, 0.8, 0.4),
                            color: rgb(1, 1, 1),
                        });

                        if (isChecked) {
                            const checkmarkSize = checkboxSize * 0.5;
                            const checkmarkX = centerX + (checkboxSize - checkmarkSize) / 2 + checkmarkSize * 0.1;

                            const checkmarkYOffset = checkmarkSize * 0.1;
                            const checkmarkY = centerY + (checkboxSize - checkmarkSize) / 2 + checkmarkSize * 0.4 - checkmarkYOffset;

                            page.drawText('V', {
                                x: checkmarkX,
                                y: checkmarkY,
                                size: checkmarkSize,
                                font,
                                color: rgb(0.2, 0.6, 0.2),
                            });
                        }
                    } else if (type === 'date') {
                        let formattedDate = value;

                        try {
                            const date = new Date(value);

                            if (!isNaN(date.getTime())) {
                                formattedDate = date.toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: '2-digit',
                                    day: '2-digit',
                                });
                            } else {
                                formattedDate = "Invalid Date";
                            }
                        } catch (dateError) {
                            logger.warn(`TASK SERVICE: Could not format date value: ${field.value}`);
                            formattedDate = "Invalid Date";
                        }

                        page.drawText(formattedDate, {
                            x: adjustedX,
                            y: adjustedY,
                            size: adjustedSize,
                            font,
                            color: rgb(0, 0, 0),
                        });
                    } else {

                        page.drawText(field.value, {
                            x: adjustedX + 5,
                            y: adjustedY,
                            size: adjustedSize,
                            font,
                            color: rgb(0, 0, 0),
                        });
                    }
                } else {
                    logger.warn(`TASK SERVICE: Field ${field.id} position (y: ${y}) is outside page bounds`);
                }
            }
        }

        const filledPdfBytes = await pdfDoc.save();
        return Buffer.from(filledPdfBytes);
    } catch (error) {
        logger.error(`TASK SERVICE: Error generating filled PDF: ${error}`);
        return new CustomError(
            TASK_RESPONSE_MSG.ERROR_GENERATING_FILL_PDF,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
};

export const TaskService = {
    createTask,
    fillFields,
    getFillInfo,
    getTaskById,
    sendReminder,
    cancelTask,
    getTasksWithTracks,
    createBulkTasks,
    generateFilledPdf,
};
