import crypto from 'crypto';
import Payment from './payment.model.js';
import Order from '../orders/order.model.js';
import { sendOrderEmail } from '../orders/order.service.js';
import { ORDER_STATUS, PAYMENT_STATUS, EMAIL_JOB_TYPES } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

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
    }

    sendSuccess(res, { message: 'Payment verified', data: { orderId: order?.orderId } });
  } catch (error) {
    next(error);
  }
};
