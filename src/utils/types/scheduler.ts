import axios, {AxiosResponse} from "axios";
import schedule from 'node-schedule';

import { createSubscriptionDates } from "../createSubscriptionDates";
import { NotificationService } from '../../services/notification';
import { PaymentStatus, TrackStatus } from '@prisma/client';
import { CustomError } from '../customError';
import { prisma } from '../../config/db';
import logger from '../logger';

import { CARDCOM_CONFIG } from "../../config/environments";
import { RESPONSE_MSG_CODE } from '../consts/reponse';

import { ICardComPaymentEvent } from "./payment";

interface ScheduledJob {
  id: string;
  job: schedule.Job;
}

class SchedulerService {
  private static instance: SchedulerService;
  private scheduledJobs: Map<string, ScheduledJob> = new Map();
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): SchedulerService {
    if (!SchedulerService.instance) {
      SchedulerService.instance = new SchedulerService();
    }
    return SchedulerService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    logger.info('SCHEDULER SERVICE: Initializing scheduler...');

    await this.loadExistingScheduledTasks();

    this.isInitialized = true;
    logger.info('SCHEDULER SERVICE: Scheduler initialized successfully');
    logger.info(`SCHEDULER SERVICE: Current time: ${new Date().toISOString()}`);
  }

  private async loadExistingScheduledTasks(): Promise<void> {
    try {
      const now = new Date();

      const scheduledTasks = await prisma.task.findMany({
        where: {
          sentTime: {
            gt: now,
          },
          tracks: {
            some: {
              status: TrackStatus.scheduled,
            },
          },
        },
        include: {
          tracks: {
            include: {
              to: true,
              from: true,
            },
          },
        },
      });

      logger.info(`SCHEDULER SERVICE: Loading ${scheduledTasks.length} existing scheduled tasks`);

      for (const task of scheduledTasks) {
        if (task.sentTime) {
          logger.info(`SCHEDULER SERVICE: Loading task ${task.id} scheduled for ${task.sentTime.toISOString()}`);
          await this.scheduleTaskJob(task.id, task.sentTime);
        }
      }
    } catch (error) {
      logger.error(`SCHEDULER SERVICE: Error loading existing scheduled tasks: ${error}`);
    }
  }

  public async schedulePaymentCheck(paymentId: string) {
        try {
            this.cancelTaskJob(paymentId);

            const now = new Date();
            const scheduledTime = new Date(now.getTime() + 10 * 60 * 1000);

            logger.info(`SCHEDULER SERVICE: Scheduling Payment check for payment ${paymentId}`);
            logger.info(`SCHEDULER SERVICE: Target execution time: ${scheduledTime.toISOString()}`);
            logger.info(`SCHEDULER SERVICE: Current time: ${now.toISOString()}`);
            logger.info(`SCHEDULER SERVICE: Time difference: 10 minutes`);

            const job = schedule.scheduleJob(scheduledTime, async () => {
                logger.info(`SCHEDULER SERVICE: Executing scheduled Payment check for payment ${paymentId} at ${now.toISOString()}`);
                try {
                    await this.checkScheduledPayment(paymentId);
                } catch (error) {
                    logger.error(`SCHEDULER SERVICE: Error scheduling payment check for payment ${paymentId}: ${error}`);
                }
            })

            if (job) {
                this.scheduledJobs.set(paymentId, {
                    id: paymentId,
                    job,
                });

                const nextRun = job.nextInvocation();
                logger.info(`SCHEDULER SERVICE: Payment ${paymentId} successfully scheduled for check`);
                logger.info(`SCHEDULER SERVICE: Scheduled execution time: ${scheduledTime.toISOString()}`);
                logger.info(`SCHEDULER SERVICE: Next execution time: ${nextRun ? nextRun.toISOString() : 'null'}`);
                logger.info(`SCHEDULER SERVICE: Job created successfully: ${job ? 'YES' : 'NO'}`);
            } else {
                throw new Error(`Failed to create payment check job for payment ${paymentId}`);
            }

        } catch (error) {
            logger.error(`SCHEDULER SERVICE: Error scheduling payment check for payment ${paymentId}: ${error}`);
        }
    }

  private async scheduleTaskJob(taskId: string, sentTime: Date): Promise<void> {
    try {
      this.cancelTaskJob(taskId);

      if (!(sentTime instanceof Date) || isNaN(sentTime.getTime())) {
        throw new Error(`Invalid date for scheduling: ${sentTime}`);
      }

      const now = new Date();
      if (sentTime <= now) {
        throw new Error(`Cannot schedule job for past time: ${sentTime.toISOString()}, current time: ${now.toISOString()}`);
      }

      logger.info(`SCHEDULER SERVICE: Scheduling Gmail notification for task ${taskId}`);
      logger.info(`SCHEDULER SERVICE: Target execution time: ${sentTime.toISOString()}`);
      logger.info(`SCHEDULER SERVICE: Current time: ${now.toISOString()}`);
      logger.info(`SCHEDULER SERVICE: Time difference: ${sentTime.getTime() - now.getTime()}ms (${Math.round((sentTime.getTime() - now.getTime()) / 1000 / 60)} minutes)`);

      const job = schedule.scheduleJob(sentTime, async () => {
        logger.info(`SCHEDULER SERVICE: Executing scheduled Gmail notification for task ${taskId} at ${new Date().toISOString()}`);
        try {
          await this.sendScheduledTask(taskId);
        } catch (error) {
          logger.error(`SCHEDULER SERVICE: Failed to send scheduled task ${taskId}: ${error}`);
        }
      });

      if (job) {
        this.scheduledJobs.set(taskId, {
          id:taskId,
          job,
        });

        const nextRun = job.nextInvocation();
        logger.info(`SCHEDULER SERVICE: Task ${taskId} successfully scheduled for Gmail notification`);
        logger.info(`SCHEDULER SERVICE: Scheduled execution time: ${sentTime.toISOString()}`);
        logger.info(`SCHEDULER SERVICE: Next execution time: ${nextRun ? nextRun.toISOString() : 'null'}`);
        logger.info(`SCHEDULER SERVICE: Job created successfully: ${job ? 'YES' : 'NO'}`);
      } else {
        throw new Error(`Failed to create scheduled job for task ${taskId}`);
      }
    } catch (error) {
      logger.error(`SCHEDULER SERVICE: Error scheduling task ${taskId}: ${error}`);
      throw error;
    }
  }

  private async sendScheduledTask(taskId: string): Promise<void> {
    try {
      const executionTime = new Date();
      logger.info(`SCHEDULER SERVICE: Starting Gmail notification for task ${taskId} at ${executionTime.toISOString()}`);

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          tracks: {
            include: {
              to: true,
              from: true,
            },
          },
          fields: true,
        },
      });

      if (!task) {
        logger.error(`SCHEDULER SERVICE: Tesk ${taskId} not found in database`);
        return;
      }

      logger.info(`SCHEDULER SERVICE: Found task ${taskId} with ${task.tracks.length} tracks`);

      await prisma.task.update({
        where: { id: taskId },
        data: { sentTime: null },
      });

      logger.info(`SCHEDULER SERVICE: Updated task ${taskId} sentTime to null`);

      const trackUpdatePromises = task.tracks.map(track =>
        prisma.track.update({
          where: { id: track.id },
          data: {
            status: TrackStatus.sent,
            statusTimes: {
              create: {
                status: TrackStatus.sent,
                time: executionTime,
              },
            },
          },
        })
      );

      await Promise.all(trackUpdatePromises);
      logger.info(`SCHEDULER SERVICE: Updated ${task.tracks.length} tracks to sent status`);

      const clientIds = task.tracks.map(track => track.to.id);
      const clientEmails = task.tracks.map(track => track.to.email).filter(Boolean);

      logger.info(`SCHEDULER SERVICE: Sending Gmail notifications to ${clientEmails.length} clients: ${clientEmails.join(', ')}`);

      try {
        await NotificationService.sendTaskNotifications({
          taskId: task.id,
          clientIds: clientIds,
          senderEmail: 'noreply@esignature.com',
          senderName: 'E-Signature',
          fields: task.fields,
        });
        logger.info(`SCHEDULER SERVICE: Gmail notifications sent successfully for task ${taskId}`);
      } catch (notificationError) {
        logger.error(`SCHEDULER SERVICE: Failed to send Gmail notifications for task ${taskId}: ${notificationError}`);
        throw notificationError;
      }

      this.scheduledJobs.delete(taskId);

      logger.info(`SCHEDULER SERVICE: Successfully completed Gmail notification for task ${taskId}`);
    } catch (error) {
      logger.error(`SCHEDULER SERVICE: Error sending scheduled task ${taskId}: ${error}`);

      await prisma.task.update({
        where: { id: taskId },
        data: { sentTime: null },
      });

      this.scheduledJobs.delete(taskId);
    }
  }

  private async checkScheduledPayment(paymentId: string) {
        try {
            const executionTime = new Date();
            logger.info(`SCHEDULER SERVICE: Starting payment checking for payment ${paymentId} at ${executionTime.toISOString()}`);

            const payment = await prisma.payment.findFirst({
                where: {id: paymentId},
                include: {
                    package: true,
                    user: true
                }
            })

            if (!payment) {
                logger.error(`SCHEDULER SERVICE: Payment ${paymentId} not found in database`);
                return;
            }

            const {lowProfileId, isVerify} = payment

            if(!isVerify) {
                const paymentResult: AxiosResponse<ICardComPaymentEvent> = await axios.post(`${CARDCOM_CONFIG.CARDCOM_BASE_URL}/LowProfile/GetLpResult`, {
                    TerminalNumber: CARDCOM_CONFIG.CARDCOM_TERMINAL_NUMBER,
                    ApiName: CARDCOM_CONFIG.CARDCOM_API_NAME,
                    LowProfileId: lowProfileId,
                })

                const {ResponseCode} = paymentResult.data

                if (ResponseCode === 0) {
                    await prisma.$transaction(async (tx) => {
                        await tx.payment.update({
                            where: {
                                id: payment.id,
                                lowProfileId
                            },
                            data: {
                                isVerify: true,
                                status: PaymentStatus.succeeded
                            }
                        })

                        const {package: packageData, user} = payment

                        const {documentLimit, contactLimit, interval} = packageData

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
                                lowProfileId,
                                contactLimit,
                                documentLimit,
                                isActive: true,
                                userId: user.id,
                                packageId: packageData.id
                            }
                        })
                    })
                } else {
                    if(ResponseCode === 5119) {
                        logger.warn(`PAYMENT SERVICE: Payment ${paymentId} is still pending`);
                        await  this.schedulePaymentCheck(paymentId)
                    } else {
                        await prisma.payment.update({
                            where: {
                                id: payment.id,
                                lowProfileId
                            },
                            data: {
                                isVerify: true,
                                status: PaymentStatus.failed
                            }
                        })
                    }
                }
            }

            this.scheduledJobs.delete(paymentId);

            logger.info(`SCHEDULER SERVICE: Successfully completed Payment checking for payment ${paymentId}`);
        } catch (error) {
            logger.error(`SCHEDULER SERVICE: Error checking scheduled payment ${paymentId}: ${error}`);

            this.scheduledJobs.delete(paymentId);
        }
    }

  private cancelTaskJob(taskId: string): void {
    const scheduledJob = this.scheduledJobs.get(taskId);
    if (scheduledJob) {
      scheduledJob.job.cancel();
      this.scheduledJobs.delete(taskId);
      logger.debug(`SCHEDULER SERVICE: Canceled existing job for task ${taskId}`);
    }
  }

  public async scheduleTask(
    taskId: string,
    sentTime: Date,
    userId: string
  ): Promise<void> {
    try {
      logger.debug(`SCHEDULER SERVICE: Scheduling task ${taskId} for ${sentTime}`);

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
        throw new CustomError(
          'Task not found or access denied',
          RESPONSE_MSG_CODE.NOT_FOUND,
          true
        );
      }

      await prisma.task.update({
        where: { id: taskId },
        data: { sentTime },
      });

      const trackUpdatePromises = task.tracks.map(track =>
        prisma.track.update({
          where: { id: track.id },
          data: { status: TrackStatus.scheduled },
        })
      );

      await Promise.all(trackUpdatePromises);

      await this.scheduleTaskJob(taskId, sentTime);

      logger.info(`SCHEDULER SERVICE: Task ${taskId} scheduled for ${sentTime}`);
    } catch (error) {
      logger.error(`SCHEDULER SERVICE: Error scheduling task ${taskId}: ${error}`);
      throw error;
    }
  }

  public async shutdown(): Promise<void> {
    logger.info('SCHEDULER SERVICE: Shutting down scheduler...');

    for (const [taskId, scheduledJob] of this.scheduledJobs) {
      scheduledJob.job.cancel();
      logger.debug(`SCHEDULER SERVICE: Canceled job for task ${taskId}`);
    }

    this.scheduledJobs.clear();
    logger.info('SCHEDULER SERVICE: Scheduler shutdown completed');
  }
}

export const schedulerService = SchedulerService.getInstance();