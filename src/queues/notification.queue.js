import { Worker } from 'bullmq';
import { bullRedis as connection } from '../config/redis.js';
import { QUEUE_NAMES, NOTIFICATION_JOB_TYPES, NOTIFICATION_TYPE } from '../common/Constants.js';
import { generateNotificationId } from '../utils/idGenerator.js';

let NotificationModel;
const getModel = async () => {
  if (!NotificationModel) {
    const m = await import('../modules/notifications/notification.model.js');
    NotificationModel = m.default;
  }
  return NotificationModel;
};

const handlers = {
  [NOTIFICATION_JOB_TYPES.ORDER_STATUS]: async ({ userId, orderId, status, title, body }) => {
    const Notification = await getModel();
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.ORDER,
      title,
      body,
      data: { orderId, status },
    });
  },
  [NOTIFICATION_JOB_TYPES.LOW_STOCK]: async ({ productId, productName, stock }) => {
    // Admin notification — could push to all admins
    const Notification = await getModel();
    const User = (await import('../modules/users/user.model.js')).default;
    const admins = await User.find({ role: 'admin' }).select('_id');
    const docs = admins.map((admin) => ({
      notificationId: generateNotificationId(),
      user: admin._id,
      type: NOTIFICATION_TYPE.SYSTEM,
      title: 'Low Stock Alert',
      body: `${productName} has only ${stock} units left.`,
      data: { productId },
    }));
    if (docs.length) await Notification.insertMany(docs);
  },
  [NOTIFICATION_JOB_TYPES.PROMO]: async ({ userIds, title, body, data }) => {
    const Notification = await getModel();
    const docs = userIds.map((userId) => ({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.PROMO,
      title,
      body,
      data: data || {},
    }));
    if (docs.length) await Notification.insertMany(docs);
  },
};

export const startNotificationWorker = () =>
  new Worker(
    QUEUE_NAMES.NOTIFICATION,
    async (job) => {
      const handler = handlers[job.name];
      if (handler) await handler(job.data);
    },
    { connection, concurrency: 10 }
  );
