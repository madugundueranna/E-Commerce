import { Queue } from 'bullmq';
import { bullRedis } from '../config/redis.js';
import { QUEUE_NAMES } from '../common/Constants.js';

export const emailQueue = new Queue(QUEUE_NAMES.EMAIL, { connection: bullRedis });
export const notificationQueue = new Queue(QUEUE_NAMES.NOTIFICATION, { connection: bullRedis });

export { bullRedis as connection };
