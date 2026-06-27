import Product from '../products/product.model.js';
import Order from './order.model.js';
import Payment from '../payments/payment.model.js';
import razorpay from '../../config/razorpay.js';
import { notificationQueue, emailQueue } from '../../queues/index.js';
import { EMAIL_JOB_TYPES, NOTIFICATION_JOB_TYPES, ORDER_STATUS, PAYMENT_STATUS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import StatusCodes from '../../common/StatusCodes.js';
import { generatePaymentId } from '../../utils/idGenerator.js';

export const decrementStock = async (items) => {
  for (const item of items) {
    const result = await Product.findOneAndUpdate(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );
    if (!result) throw new ApiError(StatusCodes.CONFLICT, `Insufficient stock for: ${item.name}`);
  }
};

export const restoreStock = async (items) => {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }
};

export const checkLowStock = async (items) => {
  for (const item of items) {
    const product = await Product.findById(item.product).select('productId name stock lowStockThreshold');
    if (product && product.stock <= product.lowStockThreshold) {
      await notificationQueue.add(NOTIFICATION_JOB_TYPES.LOW_STOCK, {
        productId: product.productId,
        productName: product.name,
        stock: product.stock,
      });
    }
  }
};

export const pushOrderStatusNotification = async (order, user) => {
  await notificationQueue.add(NOTIFICATION_JOB_TYPES.ORDER_STATUS, {
    userId: user._id,
    orderId: order.orderId,
    status: order.status,
    title: 'Order Update',
    body: `Your order ${order.orderId} is now ${order.status.replace(/_/g, ' ')}.`,
  });
};

export const initiateRefund = async (order) => {
  const payment = await Payment.findById(order.payment);
  if (!payment || payment.status !== PAYMENT_STATUS.PAID || !payment.razorpayPaymentId) return;

  try {
    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, { amount: payment.amount });
    payment.refundId = refund.id;
    payment.refundAmount = refund.amount;
    payment.refundStatus = refund.status;
    payment.status = PAYMENT_STATUS.REFUNDED;
    await payment.save();

    order.status = ORDER_STATUS.REFUNDED;
    order.statusHistory.push({ status: ORDER_STATUS.REFUNDED, note: 'Refund initiated' });
    await order.save();
  } catch {
    // Refund failed — handle manually
  }
};

export const sendOrderEmail = async (jobType, { user, order }) => {
  await emailQueue.add(jobType, {
    email: user.email,
    name: user.name,
    orderId: order.orderId,
    items: order.items,
    total: order.total,
    estimatedDelivery: order.estimatedDelivery,
    trackingNumber: order.trackingNumber,
  });
};
