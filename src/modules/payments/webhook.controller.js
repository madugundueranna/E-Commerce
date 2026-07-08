import crypto from 'crypto';
import Payment from './payment.model.js';
import Order from '../orders/order.model.js';
import { sendOrderEmail } from '../orders/order.service.js';
import { notificationQueue } from '../../queues/index.js';
import { ORDER_STATUS, PAYMENT_STATUS, EMAIL_JOB_TYPES, NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
import { sendSuccess } from '../../common/Responses.js';

export const razorpayWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const body = req.body;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== signature) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(body.toString());
    const { event: eventType, payload } = event;

    if (eventType === 'payment.captured') {
      const rpPaymentId = payload.payment.entity.id;
      const rpOrderId = payload.payment.entity.order_id;
      const rpAmount = payload.payment.entity.amount;

      const payment = await Payment.findOne({ razorpayOrderId: rpOrderId });
      if (payment && payment.status !== PAYMENT_STATUS.PAID) {
        payment.razorpayPaymentId = rpPaymentId;
        payment.status = PAYMENT_STATUS.PAID;
        await payment.save();

        const order = await Order.findByIdAndUpdate(
          payment.order,
          { status: ORDER_STATUS.CONFIRMED, $push: { statusHistory: { status: ORDER_STATUS.CONFIRMED, note: 'Payment captured via webhook' } } },
          { new: true }
        ).populate('user', 'name email');

        if (order?.user) {
          await sendOrderEmail(EMAIL_JOB_TYPES.ORDER_CONFIRMED, { user: order.user, order });
          notificationQueue.add(NOTIFICATION_JOB_TYPES.PAYMENT_SUCCESS, {
            userId: order.user._id,
            orderId: order.orderId,
            amount: rpAmount || payment.amount,
            paymentId: rpPaymentId,
          }).catch(() => {});
          notificationQueue.add(NOTIFICATION_JOB_TYPES.ORDER_STATUS, {
            userId: order.user._id,
            orderId: order.orderId,
            status: 'confirmed',
          }).catch(() => {});
        }
      }
    }

    if (eventType === 'payment.failed') {
      const rpOrderId = payload.payment.entity.order_id;
      const failureReason = payload.payment.entity.error_description || null;

      const payment = await Payment.findOne({ razorpayOrderId: rpOrderId });
      if (payment) {
        payment.status = PAYMENT_STATUS.FAILED;
        await payment.save();

        const order = await Order.findById(payment.order).select('orderId');
        if (order) {
          notificationQueue.add(NOTIFICATION_JOB_TYPES.PAYMENT_FAILED, {
            userId: payment.user,
            orderId: order.orderId,
            reason: failureReason,
          }).catch(() => {});
        }
      }
    }

    if (eventType === 'refund.processed') {
      const refundId = payload.refund.entity.id;
      const refundAmount = payload.refund.entity.amount;

      const payment = await Payment.findOneAndUpdate(
        { refundId },
        { refundStatus: 'processed', status: PAYMENT_STATUS.REFUNDED },
        { new: true }
      );

      if (payment) {
        const order = await Order.findById(payment.order).select('orderId');
        if (order) {
          notificationQueue.add(NOTIFICATION_JOB_TYPES.REFUND, {
            userId: payment.user,
            orderId: order.orderId,
            amount: refundAmount || payment.refundAmount,
            status: 'processed',
          }).catch(() => {});
        }
      }
    }

    sendSuccess(res, { message: 'Webhook processed' });
  } catch (error) {
    next(error);
  }
};
