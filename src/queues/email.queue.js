import { Worker } from 'bullmq';
import { bullRedis as connection } from '../config/redis.js';
import { sendEmail } from '../services/email.service.js';
import { otpEmailTemplate } from '../templates/otpEmail.js';
import { orderConfirmationTemplate } from '../templates/orderConfirmation.js';
import { orderShippedTemplate } from '../templates/orderShipped.js';
import { orderDeliveredTemplate } from '../templates/orderDelivered.js';
import { QUEUE_NAMES, EMAIL_JOB_TYPES } from '../common/Constants.js';

const handlers = {
  [EMAIL_JOB_TYPES.OTP]: async ({ email, name, otp }) => {
    const { subject, html } = otpEmailTemplate({ name, otp });
    await sendEmail({ to: email, subject, html });
  },
  [EMAIL_JOB_TYPES.ORDER_CONFIRMED]: async ({ email, name, orderId, items, total, estimatedDelivery }) => {
    const { subject, html } = orderConfirmationTemplate({ name, orderId, items, total, estimatedDelivery });
    await sendEmail({ to: email, subject, html });
  },
  [EMAIL_JOB_TYPES.ORDER_SHIPPED]: async ({ email, name, orderId, trackingNumber, estimatedDelivery }) => {
    const { subject, html } = orderShippedTemplate({ name, orderId, trackingNumber, estimatedDelivery });
    await sendEmail({ to: email, subject, html });
  },
  [EMAIL_JOB_TYPES.ORDER_DELIVERED]: async ({ email, name, orderId }) => {
    const { subject, html } = orderDeliveredTemplate({ name, orderId });
    await sendEmail({ to: email, subject, html });
  },
  [EMAIL_JOB_TYPES.ABANDONED_CART]: async ({ email, name }) => {
    await sendEmail({
      to: email,
      subject: 'You left something behind!',
      html: `<p>Hi ${name}, you have items in your cart. Complete your purchase before they sell out!</p>`,
    });
  },
};

export const startEmailWorker = () =>
  new Worker(
    QUEUE_NAMES.EMAIL,
    async (job) => {
      const handler = handlers[job.name];
      if (handler) await handler(job.data);
    },
    { connection, concurrency: 5 }
  );
