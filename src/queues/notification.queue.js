import { Worker } from 'bullmq';
import { bullRedis as connection } from '../config/redis.js';
import {
  QUEUE_NAMES,
  NOTIFICATION_JOB_TYPES,
  NOTIFICATION_TYPE,
  NOTIFICATION_PRIORITY,
  NOTIFICATION_REF_TYPE,
} from '../common/Constants.js';
import { generateNotificationId } from '../utils/idGenerator.js';

let NotificationModel;
const getModel = async () => {
  if (!NotificationModel) {
    const m = await import('../modules/notifications/notification.model.js');
    NotificationModel = m.default;
  }
  return NotificationModel;
};

// Build friendly status messages
const ORDER_STATUS_MESSAGES = {
  pending: { title: '🛒 Order Placed', body: (id) => `Your order ${id} has been placed and is awaiting confirmation.` },
  confirmed: { title: '✅ Order Confirmed', body: (id) => `Great news! Your order ${id} has been confirmed and is being prepared.` },
  processing: { title: '⚙️ Order Processing', body: (id) => `Your order ${id} is being packed and prepared for dispatch.` },
  shipped: { title: '🚚 Order Shipped', body: (id, tracking) => `Your order ${id} is on its way!${tracking ? ` Tracking: ${tracking}` : ''}` },
  out_for_delivery: { title: '🏃 Out for Delivery', body: (id) => `Your order ${id} is out for delivery. Expect it today!` },
  delivered: { title: '🎉 Order Delivered', body: (id) => `Your order ${id} has been delivered. Enjoy your purchase!` },
  canceled: { title: '❌ Order Cancelled', body: (id) => `Your order ${id} has been cancelled. Refund (if applicable) will be processed shortly.` },
  returned: { title: '↩️ Return Initiated', body: (id) => `Return for order ${id} has been initiated. We'll keep you updated.` },
  refunded: { title: '💰 Refund Processed', body: (id) => `Your refund for order ${id} has been processed. Amount will be credited in 5–7 business days.` },
};

const STATUS_PRIORITY = {
  delivered: NOTIFICATION_PRIORITY.HIGH,
  out_for_delivery: NOTIFICATION_PRIORITY.HIGH,
  canceled: NOTIFICATION_PRIORITY.HIGH,
  shipped: NOTIFICATION_PRIORITY.NORMAL,
  confirmed: NOTIFICATION_PRIORITY.NORMAL,
  refunded: NOTIFICATION_PRIORITY.HIGH,
  pending: NOTIFICATION_PRIORITY.NORMAL,
};

const handlers = {
  [NOTIFICATION_JOB_TYPES.ORDER_STATUS]: async ({ userId, orderId, status, title, body, trackingNumber }) => {
    const Notification = await getModel();
    const statusMsg = ORDER_STATUS_MESSAGES[status] || { title: title || 'Order Update', body: () => body || `Your order ${orderId} status is now ${status}.` };
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.ORDER,
      title: statusMsg.title,
      body: statusMsg.body(orderId, trackingNumber),
      referenceType: NOTIFICATION_REF_TYPE.ORDER,
      referenceId: orderId,
      priority: STATUS_PRIORITY[status] || NOTIFICATION_PRIORITY.NORMAL,
      data: { orderId, status },
    });
  },

  [NOTIFICATION_JOB_TYPES.PAYMENT_SUCCESS]: async ({ userId, orderId, amount, paymentId }) => {
    const Notification = await getModel();
    const formatted = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount / 100);
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.PAYMENT,
      title: '💳 Payment Successful',
      body: `Payment of ${formatted} for order ${orderId} was successful. Thank you!`,
      referenceType: NOTIFICATION_REF_TYPE.ORDER,
      referenceId: orderId,
      priority: NOTIFICATION_PRIORITY.HIGH,
      data: { orderId, paymentId, amount },
    });
  },

  [NOTIFICATION_JOB_TYPES.PAYMENT_FAILED]: async ({ userId, orderId, reason }) => {
    const Notification = await getModel();
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.PAYMENT,
      title: '⚠️ Payment Failed',
      body: `Your payment for order ${orderId} could not be processed.${reason ? ` Reason: ${reason}` : ' Please retry or use a different payment method.'}`,
      referenceType: NOTIFICATION_REF_TYPE.ORDER,
      referenceId: orderId,
      priority: NOTIFICATION_PRIORITY.URGENT,
      data: { orderId, reason },
    });
  },

  [NOTIFICATION_JOB_TYPES.REFUND]: async ({ userId, orderId, amount, status }) => {
    const Notification = await getModel();
    const isComplete = status === 'processed';
    const formatted = amount ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount / 100) : '';
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.PAYMENT,
      title: isComplete ? '✅ Refund Completed' : '🔄 Refund Initiated',
      body: isComplete
        ? `Your refund${formatted ? ` of ${formatted}` : ''} for order ${orderId} has been processed. Expect credit in 5–7 business days.`
        : `A refund has been initiated for order ${orderId}. We'll notify you once it's processed.`,
      referenceType: NOTIFICATION_REF_TYPE.ORDER,
      referenceId: orderId,
      priority: NOTIFICATION_PRIORITY.HIGH,
      data: { orderId, amount, status },
    });
  },

  [NOTIFICATION_JOB_TYPES.ACCOUNT]: async ({ userId, subType, title, body }) => {
    const Notification = await getModel();
    const ACCOUNT_MESSAGES = {
      welcome: { title: '🎉 Welcome to the Family!', body: 'Your account has been verified. Start shopping and enjoy exclusive deals!' },
      password_reset: { title: '🔐 Password Changed', body: 'Your account password was changed. If you did not do this, please contact support immediately.' },
      login: { title: '👤 New Login', body: 'A new login to your account was detected. If this was not you, please secure your account.' },
    };
    const msg = ACCOUNT_MESSAGES[subType] || { title: title || 'Account Update', body: body || 'Your account information has been updated.' };
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.ACCOUNT,
      title: msg.title,
      body: msg.body,
      referenceType: NOTIFICATION_REF_TYPE.ACCOUNT,
      referenceId: null,
      priority: subType === 'password_reset' ? NOTIFICATION_PRIORITY.HIGH : NOTIFICATION_PRIORITY.NORMAL,
      data: { subType },
    });
  },

  [NOTIFICATION_JOB_TYPES.REVIEW]: async ({ userId, productId, productSlug, productName, status }) => {
    const Notification = await getModel();
    const isApproved = status === 'approved';
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.REVIEW,
      title: isApproved ? '⭐ Review Published' : '🔍 Review Under Review',
      body: isApproved
        ? `Your review for "${productName}" has been approved and is now live.`
        : `Your review for "${productName}" is being reviewed by our team.`,
      referenceType: NOTIFICATION_REF_TYPE.PRODUCT,
      referenceId: productSlug || productId,
      priority: NOTIFICATION_PRIORITY.LOW,
      data: { productId, productSlug, productName, status },
    });
  },

  [NOTIFICATION_JOB_TYPES.LOW_STOCK]: async ({ productId, productSlug, productName, stock }) => {
    const Notification = await getModel();
    const User = (await import('../modules/users/user.model.js')).default;
    const admins = await User.find({ role: 'admin' }).select('_id');
    const docs = admins.map((admin) => ({
      notificationId: generateNotificationId(),
      user: admin._id,
      type: NOTIFICATION_TYPE.SYSTEM,
      title: '⚠️ Low Stock Alert',
      body: `"${productName}" has only ${stock} unit${stock !== 1 ? 's' : ''} remaining. Restock soon.`,
      referenceType: NOTIFICATION_REF_TYPE.PRODUCT,
      referenceId: productSlug || productId,
      priority: NOTIFICATION_PRIORITY.HIGH,
      data: { productId, productSlug, stock },
    }));
    if (docs.length) await Notification.insertMany(docs);
  },

  [NOTIFICATION_JOB_TYPES.BACK_IN_STOCK]: async ({ userIds, productId, productName, productSlug }) => {
    const Notification = await getModel();
    const docs = userIds.map((userId) => ({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.WISHLIST,
      title: '🎊 Back in Stock!',
      body: `"${productName}" from your wishlist is back in stock. Grab it before it's gone!`,
      referenceType: NOTIFICATION_REF_TYPE.PRODUCT,
      referenceId: productSlug || productId,
      priority: NOTIFICATION_PRIORITY.HIGH,
      data: { productId, productName },
    }));
    if (docs.length) await Notification.insertMany(docs);
  },

  [NOTIFICATION_JOB_TYPES.WISHLIST_PRICE_DROP]: async ({ userIds, productId, productName, productSlug, oldPrice, newPrice }) => {
    const Notification = await getModel();
    const fmt = (p) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(p);
    const docs = userIds.map((userId) => ({
      notificationId: generateNotificationId(),
      user: userId,
      type: NOTIFICATION_TYPE.WISHLIST,
      title: '🏷️ Price Drop Alert!',
      body: `"${productName}" in your wishlist dropped from ${fmt(oldPrice)} to ${fmt(newPrice)}. Shop now!`,
      referenceType: NOTIFICATION_REF_TYPE.PRODUCT,
      referenceId: productSlug || productId,
      priority: NOTIFICATION_PRIORITY.HIGH,
      data: { productId, productName, oldPrice, newPrice },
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
      referenceType: null,
      referenceId: null,
      priority: NOTIFICATION_PRIORITY.NORMAL,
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
      else console.warn('[NotificationWorker] Unknown job type:', job.name);
    },
    { connection, concurrency: 10 }
  );
