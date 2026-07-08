import crypto from 'crypto';
import Payment from './payment.model.js';
import Order from '../orders/order.model.js';
import Cart from '../cart/cart.model.js';
import razorpay from '../../config/razorpay.js';
import { sendOrderEmail } from '../orders/order.service.js';
import { notificationQueue } from '../../queues/index.js';
import { ORDER_STATUS, PAYMENT_STATUS, EMAIL_JOB_TYPES, NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

// ── Auth: Create Razorpay order before checkout ────────────────────────────
// For cart checkout, amount is read server-side from the cart (tamper-proof).
// For Buy Now, the client passes `amount`; the order controller re-validates it.
export const initiateRazorpayOrder = async (req, res, next) => {
  try {
    let amount = req.body?.amount;

    if (!amount) {
      const cart = await Cart.findOne({ user: req.user._id });
      const validItems = (cart?.items || []).filter((i) => i.productId);
      if (!cart || validItems.length === 0) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Cart is empty');
      }
      if (!cart.total || cart.total <= 0) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid cart total');
      }
      amount = cart.total;
    }

    if (amount <= 0) throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid amount');

    const rpOrder = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });

    sendSuccess(res, {
      data: {
        razorpayOrderId: rpOrder.id,
        keyId: process.env.RAZORPAY_KEY_ID,
        amount,
        currency: 'INR',
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Payment verification failed');
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) throw new ApiError(StatusCodes.NOT_FOUND, 'Payment record not found');

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = PAYMENT_STATUS.PAID;
    await payment.save();

    const order = await Order.findByIdAndUpdate(
      payment.order,
      { status: ORDER_STATUS.CONFIRMED, $push: { statusHistory: { status: ORDER_STATUS.CONFIRMED } } },
      { new: true }
    ).populate('user', 'name email');

    if (order?.user) {
      await sendOrderEmail(EMAIL_JOB_TYPES.ORDER_CONFIRMED, { user: order.user, order });
      notificationQueue.add(NOTIFICATION_JOB_TYPES.PAYMENT_SUCCESS, {
        userId: order.user._id,
        orderId: order.orderId,
        amount: payment.amount,
        paymentId: razorpayPaymentId,
      }).catch(() => {});
      notificationQueue.add(NOTIFICATION_JOB_TYPES.ORDER_STATUS, {
        userId: order.user._id,
        orderId: order.orderId,
        status: 'confirmed',
      }).catch(() => {});
    }

    sendSuccess(res, { message: 'Payment verified', data: { orderId: order?.orderId } });
  } catch (error) {
    next(error);
  }
};
