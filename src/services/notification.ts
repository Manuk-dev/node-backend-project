import { CustomError } from '../utils/customError';
import { RESPONSE_MSG_CODE } from '../utils/consts/reponse';
import logger from '../utils/logger';
import { sendEmail } from '../utils/nodemailer';
import { prisma } from '../config/db';
import { CORE } from '../config/environments';
import { promises as fs } from 'fs';
import path from 'path';
import {NOTIFICATIONS_RESPONSE_MSG, TASK_RESPONSE_MSG} from '../utils/consts/responseMsg';
import { sendWhatsApp } from '../utils/socket/whatsapp';

interface ISendTaskNotification {
  taskId: string;
  clientIds: string[];
  senderEmail: string;
  senderName: string;
  message?: string;
}

const TEMPLATE_PATH = path.join(__dirname, '../templates/emails/sign-document.html');

async function generateEmailContent({
  clientName,
  fields,
}: {
  clientName: string;
  fields: any[];
}) {
  let templateHtml = await fs.readFile(TEMPLATE_PATH, 'utf8');

  const logoUrl = `${CORE.CLIENT_URL}/logo.png`;
  const signerName = clientName;
  const actionUrl = `${CORE.CLIENT_URL}/sign-document?taskId=${fields[0]?.taskId}&clientId=${fields[0]?.receiverId}`;

  templateHtml = templateHtml
    .replace(/{{signer_name}}/g, signerName)
    .replace(/{{verification_url}}/g, actionUrl);

  return templateHtml;
}

const sendTaskNotifications = async (notificationData: ISendTaskNotification & { fields?: any[] }) => {
  try {
    logger.debug(`NOTIFICATION SERVICE: Starting to send notifications for task ${notificationData.taskId}`);

    const task = await prisma.task.findUnique({
      where: { id: notificationData.taskId },
      include: {
        file: true,
        fields: {
          include: {
            receiver: true,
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

    const clients = await prisma.client.findMany({
      where: {
        id: { in: notificationData.clientIds },
      },
    });

    const notifyPromises = clients.map(async (client) => {
      const dbField = task.fields.find(field => field.receiverId === client.id);
      const sendType = dbField?.sendType || 'email';
      if (sendType === 'email' && client.email) {
        const emailContent = await generateEmailContent({
          clientName: client.name,
          fields: [dbField],
        });
        try {
          await sendEmail(
            client.email,
            `Document for Signature - ${task.file.name}`,
            '',
            emailContent
          );
          logger.debug(`NOTIFICATION SERVICE: Email sent successfully to ${client.email}`);
        } catch (error) {
          logger.error(`NOTIFICATION SERVICE: Failed to send email to ${client.email}: ${error}`);
        }
      } else if (sendType === 'whatsApp' && client.whatsApp) {
        try {
          await sendWhatsApp({
            type: 'template',
            to: client.whatsApp,
            template: {
              name: 'e_sign_document',
              language: { code: 'en' },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: client.name },
                    { type: 'text', text: 'QuickSign' },
                  ]
                },
                {
                  type: 'button',
                  sub_type: 'url',
                  index: 0,
                  parameters: [
                    {
                      type: 'text',
                      text: `sign-document?taskId=${task.id}&clientId=${client.id}`
                    }
                  ]
                }
              ]
            }
          });
        } catch (error) {
          logger.error(`NOTIFICATION SERVICE: Failed to send WhatsApp to ${client.whatsApp}: ${error}`);
        }
      } else {
        logger.warn(`NOTIFICATION SERVICE: No valid contact method for client ${client.id}`);
      }
    });

    await Promise.all(notifyPromises);

    logger.debug(`NOTIFICATION SERVICE: Notifications sent successfully for task ${notificationData.taskId}`);
    return { success: true, clientsNotified: clients.length };
  } catch (error) {
    logger.error(`NOTIFICATION SERVICE: Error sending notifications: ${error}`);
    return new CustomError(
      error instanceof CustomError ? error.message : 'Failed to send notifications',
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

const updateAsReadNotifications = async (notificationIds: string[]) => {
  try {
    logger.debug(`NOTIFICATION SERVICE: Starting to update notifications`);
  
    const notifications = await prisma.notification.findMany({
      where: {
        id: { in: notificationIds },
      },
    });

    console.log(notifications)

    if (!notifications.length) {
      return new CustomError(
          NOTIFICATIONS_RESPONSE_MSG.NOT_FOUND_NOTIFICATIONS,
          RESPONSE_MSG_CODE.NOT_FOUND,
          true
      );
    }

    const updateResult = await prisma.notification.updateMany({
      where: {
        id: {in: notificationIds},
      },
      data: {
        read: true,
      },
    });

    logger.debug(`NOTIFICATION SERVICE: Successfully updated ${updateResult.count} notifications as read`);
    return { success: true, updatedCount: updateResult.count };
  } catch (error) {
    return new CustomError(NOTIFICATIONS_RESPONSE_MSG.ERROR_UPDATE_AS_READ_NOTIFICATIONS, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
  }
}

const getUserNotifications = async (userId: string) => {
  try {
    logger.debug(`NOTIFICATION SERVICE: Starting to get notifications for user ${userId}`);

    const notifications = await prisma.notification.findMany({
      where: {
        userId: userId,
      },
      include: {
        task: {
          include: {
            file: true,
            tracks: {
              include: {
                from: true,
                to: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    whatsApp: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!notifications.length) {
      return new CustomError(
        NOTIFICATIONS_RESPONSE_MSG.NOT_FOUND_NOTIFICATIONS,
        RESPONSE_MSG_CODE.NOT_FOUND,
        true
      );
    }

    const processedNotifications = notifications.map((notification) => {
      const file = notification.task?.file ? {
        id: notification.task.file.id,
        path: notification.task.file.path,
        name: notification.task.file.name,
        folderId: null,
        createdAt: notification.task.file.createdAt.toISOString(),
      } : null;

      const tracks = notification.task?.tracks?.map((track) => ({
        id: track.id,
        status: track.status,
        fromId: track.fromId,
        toId: track.toId,
        taskId: track.taskId || '',
        createdAt: track.createdAt.toISOString(),
        from: {
          id: track.from.id,
          name: track.from.name,
          surname: track.from.surname,
          email: track.from.email,
          phoneNumber: track.from.phoneNumber,
          password: track.from.password || '',
          subscriptionId: null,
          signature: null,
          isVerified: track.from.isVerified,
          isAdmin: track.from.isAdmin,
          createdAt: track.from.createdAt.toISOString(),
        },
      })) || [];

      return {
        id: notification.id,
        userId: notification.userId,
        taskId: notification.taskId || '',
        message: notification.message,
        read: notification.read,
        createdAt: notification.createdAt.toISOString(),
        sentTime: notification.task?.sentTime ? notification.task.sentTime.toISOString() : null,
        fileId: notification.task?.fileId || '',
        file: file,
        tracks: tracks,
      };
    });

    logger.debug(`NOTIFICATION SERVICE: Successfully retrieved ${processedNotifications.length} notifications for user ${userId}`);
    return processedNotifications;
  } catch (error) {
    logger.error(`NOTIFICATION SERVICE: Error getting user notifications: ${error}`);
    return new CustomError(
      NOTIFICATIONS_RESPONSE_MSG.ERROR_GETTING_USER_NOTIFICATIONS,
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
}

export const NotificationService = {
  sendTaskNotifications,
  updateAsReadNotifications,
  getUserNotifications,
}; 