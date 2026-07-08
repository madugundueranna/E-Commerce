import crypto from 'crypto';
import Cart from '../cart/cart.model.js';
import Order from './order.model.js';
import Address from '../addresses/address.model.js';
import Product from '../products/product.model.js';
import Coupon from '../coupons/coupon.model.js';
import Payment from '../payments/payment.model.js';
import { decrementStock, restoreStock, checkLowStock, pushOrderStatusNotification, sendOrderEmail, initiateRefund } from './order.service.js';
import { notificationQueue } from '../../queues/index.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, EMAIL_JOB_TYPES, NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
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
    const { addressId, paymentMethod, couponCode, razorpayPaymentId, razorpaySignature, razorpayOrderId } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate('coupon');
    // Drop legacy items that pre-date the productId snapshot migration
    const validItems = (cart?.items || []).filter((i) => i.productId);
    if (!cart || validItems.length === 0) throw new ApiError(StatusCodes.BAD_REQUEST, 'Cart is empty');

    const address = await Address.findOne({ addressId, user: req.user._id });
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');

    // For Razorpay: verify payment signature BEFORE creating any DB records.
    // The Razorpay order was created earlier via POST /payments/razorpay/initiate.
    if (paymentMethod === PAYMENT_METHOD.RAZORPAY) {
      if (!razorpayPaymentId || !razorpaySignature || !razorpayOrderId) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Payment proof is required (razorpayPaymentId, razorpaySignature, razorpayOrderId)');
      }
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');
      if (expectedSignature !== razorpaySignature) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Payment verification failed — invalid signature');
      }
    }

    // Cart items now store productId (custom string) + name/thumbnail snapshots.
    // Batch-lookup the internal ObjectIds needed by the Order and stock-decrement logic.
    const cartProductIds = validItems.map((i) => i.productId);
    const productDocs = await Product.find({ productId: { $in: cartProductIds } })
      .select('_id productId stock')
      .lean();
    const productMap = Object.fromEntries(productDocs.map((p) => [p.productId, p]));

    // Validate every product is still found (handles deleted products)
    for (const item of validItems) {
      if (!productMap[item.productId]) {
        throw new ApiError(StatusCodes.BAD_REQUEST, `Product "${item.name}" is no longer available`);
      }
    }

    const orderItems = validItems.map((item) => ({
      product: productMap[item.productId]._id,  // ObjectId for Order schema
      name: item.name,
      image: item.thumbnail,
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

    // Both methods produce a CONFIRMED order:
    // - COD: confirmed on placement
    // - Razorpay: signature was verified above, so payment is already captured
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      subtotal: cart.subtotal,
      discount: cart.discount,
      tax: cart.tax,
      total: cart.total,
      coupon: couponSnapshot,
      status: ORDER_STATUS.CONFIRMED,
      statusHistory: [{ status: ORDER_STATUS.CONFIRMED }],
    });

    const paymentDoc = await Payment.create({
      paymentId: generatePaymentId(),
      order: order._id,
      user: req.user._id,
      method: paymentMethod === PAYMENT_METHOD.RAZORPAY ? PAYMENT_METHOD.RAZORPAY : PAYMENT_METHOD.COD,
      amount: cart.total,
      status: paymentMethod === PAYMENT_METHOD.RAZORPAY ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
      ...(paymentMethod === PAYMENT_METHOD.RAZORPAY && { razorpayOrderId, razorpayPaymentId, razorpaySignature }),
    });
    await Order.findByIdAndUpdate(order._id, { payment: paymentDoc._id });

    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [], coupon: undefined, subtotal: 0, discount: 0, tax: 0, total: 0 }
    );

    await sendOrderEmail(EMAIL_JOB_TYPES.ORDER_CONFIRMED, { user: req.user, order });
    await checkLowStock(orderItems);

    if (paymentMethod === PAYMENT_METHOD.RAZORPAY) {
      notificationQueue.add(NOTIFICATION_JOB_TYPES.PAYMENT_SUCCESS, {
        userId: req.user._id,
        orderId: order.orderId,
        amount: cart.total,
        paymentId: razorpayPaymentId,
      }).catch(() => {});
      notificationQueue.add(NOTIFICATION_JOB_TYPES.ORDER_STATUS, {
        userId: req.user._id,
        orderId: order.orderId,
        status: ORDER_STATUS.CONFIRMED,
      }).catch(() => {});
    }

    sendSuccess(res, {
      statusCode: StatusCodes.CREATED,
      message: 'Order placed',
      data: { orderId: order.orderId, total: order.total },
    });
  } catch (error) {
    next(error);
  }
};

export const buyNow = async (req, res, next) => {
  try {
    const { productId, quantity, variant, addressId, paymentMethod, razorpayPaymentId, razorpaySignature, razorpayOrderId } = req.body;

    const product = await Product.findOne({ productId, isActive: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    if (product.stock < quantity) throw new ApiError(StatusCodes.BAD_REQUEST, `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available`);

    const address = await Address.findOne({ addressId, user: req.user._id });
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');

    // Verify Razorpay payment signature BEFORE creating any DB records
    if (paymentMethod === PAYMENT_METHOD.RAZORPAY) {
      if (!razorpayPaymentId || !razorpaySignature || !razorpayOrderId) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Payment proof is required (razorpayPaymentId, razorpaySignature, razorpayOrderId)');
      }
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');
      if (expectedSignature !== razorpaySignature) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Payment verification failed — invalid signature');
      }
    }

    const orderItem = {
      product: product._id,
      name: product.name,
      image: product.thumbnail,
      price: product.price,
      quantity,
      variant: variant || undefined,
    };

    await decrementStock([orderItem]);

    const subtotal = product.price * quantity;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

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
      items: [orderItem],
      shippingAddress,
      subtotal,
      discount: 0,
      tax,
      total,
      status: ORDER_STATUS.CONFIRMED,
      statusHistory: [{ status: ORDER_STATUS.CONFIRMED }],
    });

    const paymentDoc = await Payment.create({
      paymentId: generatePaymentId(),
      order: order._id,
      user: req.user._id,
      method: paymentMethod === PAYMENT_METHOD.RAZORPAY ? PAYMENT_METHOD.RAZORPAY : PAYMENT_METHOD.COD,
      amount: total,
      status: paymentMethod === PAYMENT_METHOD.RAZORPAY ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
      ...(paymentMethod === PAYMENT_METHOD.RAZORPAY && { razorpayOrderId, razorpayPaymentId, razorpaySignature }),
    });
    order.payment = paymentDoc._id;
    await order.save();

    await sendOrderEmail(EMAIL_JOB_TYPES.ORDER_CONFIRMED, { user: req.user, order });
    await checkLowStock([orderItem]);

    if (paymentMethod === PAYMENT_METHOD.RAZORPAY) {
      notificationQueue.add(NOTIFICATION_JOB_TYPES.PAYMENT_SUCCESS, {
        userId: req.user._id,
        orderId: order.orderId,
        amount: total,
        paymentId: razorpayPaymentId,
      }).catch(() => {});
      notificationQueue.add(NOTIFICATION_JOB_TYPES.ORDER_STATUS, {
        userId: req.user._id,
        orderId: order.orderId,
        status: ORDER_STATUS.CONFIRMED,
      }).catch(() => {});
    }

    sendSuccess(res, {
      statusCode: StatusCodes.CREATED,
      message: 'Order placed',
      data: { orderId: order.orderId, total: order.total },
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
    order.cancelReason = req.body.reason;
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
