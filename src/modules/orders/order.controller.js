import Cart from '../cart/cart.model.js';
import Order from './order.model.js';
import Address from '../addresses/address.model.js';
import Coupon from '../coupons/coupon.model.js';
import Payment from '../payments/payment.model.js';
import razorpay from '../../config/razorpay.js';
import { decrementStock, restoreStock, checkLowStock, pushOrderStatusNotification, sendOrderEmail, initiateRefund } from './order.service.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, EMAIL_JOB_TYPES } from '../../common/Constants.js';
import { generatePaymentId } from '../../utils/idGenerator.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const ORDER_SORT_MAP = {
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
  total_desc: { total: -1 },
  total_asc: { total: 1 },
};

const sanitize = ({ _id, __v, ...rest }) => rest;

export const placeOrder = async (req, res, next) => {
  try {
    const { addressId, paymentMethod, couponCode } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').populate('coupon');
    if (!cart || cart.items.length === 0) throw new ApiError(StatusCodes.BAD_REQUEST, 'Cart is empty');

    const address = await Address.findOne({ addressId, user: req.user._id });
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');

    const orderItems = cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      image: item.product.thumbnail,
      price: item.price,
      quantity: item.quantity,
      variant: item.variant,
    }));

    await decrementStock(orderItems);

    let couponSnapshot = undefined;
    let coupon = cart.coupon;
    if (couponCode && !coupon) {
      coupon = await Coupon.findOne({ code: couponCode, isActive: true });
    }
    if (coupon) {
      couponSnapshot = { code: coupon.code, discount: cart.discount };
      await Coupon.updateOne(
        { _id: coupon._id },
        { $inc: { usedCount: 1 }, $push: { usedBy: { user: req.user._id, usedAt: new Date() } } }
      );
    }

    const shippingAddress = {
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
    };

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      subtotal: cart.subtotal,
      discount: cart.discount,
      tax: cart.tax,
      total: cart.total,
      coupon: couponSnapshot,
      status: paymentMethod === PAYMENT_METHOD.COD ? ORDER_STATUS.CONFIRMED : ORDER_STATUS.PENDING,
      statusHistory: [{ status: paymentMethod === PAYMENT_METHOD.COD ? ORDER_STATUS.CONFIRMED : ORDER_STATUS.PENDING }],
    });

    let razorpayOrderId;
    if (paymentMethod === PAYMENT_METHOD.RAZORPAY) {
      const rpOrder = await razorpay.orders.create({
        amount: cart.total,
        currency: 'INR',
        receipt: order.orderId,
      });
      razorpayOrderId = rpOrder.id;
      const payment = await Payment.create({
        paymentId: generatePaymentId(),
        order: order._id,
        user: req.user._id,
        razorpayOrderId: rpOrder.id,
        method: PAYMENT_METHOD.RAZORPAY,
        amount: cart.total,
        status: PAYMENT_STATUS.PENDING,
      });
      order.payment = payment._id;
      await order.save();
    } else {
      const payment = await Payment.create({
        paymentId: generatePaymentId(),
        order: order._id,
        user: req.user._id,
        method: PAYMENT_METHOD.COD,
        amount: cart.total,
        status: PAYMENT_STATUS.PENDING,
      });
      order.payment = payment._id;
      await order.save();
    }

    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], coupon: undefined, subtotal: 0, discount: 0, tax: 0, total: 0 });

    if (paymentMethod === PAYMENT_METHOD.COD) {
      await sendOrderEmail(EMAIL_JOB_TYPES.ORDER_CONFIRMED, { user: req.user, order });
    }

    await checkLowStock(orderItems);

    sendSuccess(res, {
      statusCode: StatusCodes.CREATED,
      message: 'Order placed',
      data: {
        orderId: order.orderId,
        total: order.total,
        ...(razorpayOrderId && { razorpayOrderId, keyId: process.env.RAZORPAY_KEY_ID }),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { status, sort, fromDate, toDate, minTotal, maxTotal } = req.query;
    const filter = { user: req.user._id };

    if (status) filter.status = status;
    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = fromDate;
      if (toDate) filter.createdAt.$lte = toDate;
    }
    if (minTotal !== undefined || maxTotal !== undefined) {
      filter.total = {};
      if (minTotal !== undefined) filter.total.$gte = minTotal;
      if (maxTotal !== undefined) filter.total.$lte = maxTotal;
    }

    const sortOption = ORDER_SORT_MAP[sort] || ORDER_SORT_MAP.createdAt_desc;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort(sortOption).skip(skip).limit(limit).populate('payment', 'paymentId method status amount').lean(),
      Order.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { orders: orders.map(sanitize), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId, user: req.user._id })
      .populate('payment', 'paymentId method status amount razorpayPaymentId')
      .lean();
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');
    sendSuccess(res, { data: { order: sanitize(order) } });
  } catch (error) {
    next(error);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');
    if (![ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.status)) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Order cannot be canceled at this stage');
    }

    await restoreStock(order.items);
    order.status = ORDER_STATUS.CANCELED;
    order.cancelReason = req.body.reason || 'Canceled by customer';
    order.statusHistory.push({ status: ORDER_STATUS.CANCELED, note: order.cancelReason });
    await order.save();

    await initiateRefund(order);
    await pushOrderStatusNotification(order, req.user);
    sendSuccess(res, { message: 'Order canceled' });
  } catch (error) {
    next(error);
  }
};

export const returnOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');
    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Only delivered orders can be returned');
    }
    const deliveredEntry = order.statusHistory.slice().reverse().find((h) => h.status === ORDER_STATUS.DELIVERED);
    if (deliveredEntry && Date.now() - deliveredEntry.timestamp > 7 * 24 * 60 * 60 * 1000) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Return window has expired');
    }

    order.status = ORDER_STATUS.RETURNED;
    order.returnReason = req.body.reason;
    order.statusHistory.push({ status: ORDER_STATUS.RETURNED, note: req.body.reason });
    await order.save();
    await initiateRefund(order);
    await pushOrderStatusNotification(order, req.user);
    sendSuccess(res, { message: 'Return request submitted' });
  } catch (error) {
    next(error);
  }
};
