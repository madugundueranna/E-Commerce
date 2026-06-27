import User from '../users/user.model.js';
import Product from '../products/product.model.js';
import Order from '../orders/order.model.js';
import Category from '../categories/category.model.js';
import Review from '../reviews/review.model.js';
import Coupon from '../coupons/coupon.model.js';
import Payment from '../payments/payment.model.js';
import { sendOrderEmail, pushOrderStatusNotification } from '../orders/order.service.js';
import { createCategory, updateCategory, deleteCategory } from '../categories/category.controller.js';
import { createCoupon, updateCoupon, deleteCoupon, getAllCoupons } from '../coupons/coupon.controller.js';
import {
  createProduct, updateProduct, addProductImages, deleteProductImage,
  setProductStatus, deleteProduct,
} from '../products/product.controller.js';
import { moderateReview, deleteReview, getAllReviews } from '../reviews/review.controller.js';
import { cacheRemember, cacheDel } from '../../services/cache.service.js';
import { CACHE_KEYS, CACHE_TTL, ORDER_STATUS, EMAIL_JOB_TYPES } from '../../common/Constants.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, password, otp, refreshTokens, ...rest }) => rest;

// ── Dashboard ──────────────────────────────────────────────────────────────

export const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await cacheRemember(CACHE_KEYS.ADMIN_STATS, CACHE_TTL.ADMIN_STATS, async () => {
      const now = new Date();
      const startOfDay = new Date(now.setHours(0, 0, 0, 0));
      const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - 7);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        totalUsers,
        ordersByStatus,
        revenueToday,
        revenueWeek,
        revenueMonth,
        revenueTotal,
        topProducts,
        lowStock,
      ] = await Promise.all([
        User.countDocuments({ role: 'user' }),
        Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Order.aggregate([
          { $match: { createdAt: { $gte: startOfDay }, status: { $nin: ['canceled', 'returned'] } } },
          { $group: { _id: null, revenue: { $sum: '$total' } } },
        ]),
        Order.aggregate([
          { $match: { createdAt: { $gte: startOfWeek }, status: { $nin: ['canceled', 'returned'] } } },
          { $group: { _id: null, revenue: { $sum: '$total' } } },
        ]),
        Order.aggregate([
          { $match: { createdAt: { $gte: startOfMonth }, status: { $nin: ['canceled', 'returned'] } } },
          { $group: { _id: null, revenue: { $sum: '$total' } } },
        ]),
        Order.aggregate([
          { $match: { status: { $nin: ['canceled', 'returned'] } } },
          { $group: { _id: null, revenue: { $sum: '$total' } } },
        ]),
        Order.aggregate([
          { $unwind: '$items' },
          { $group: { _id: '$items.product', name: { $first: '$items.name' }, totalSold: { $sum: '$items.quantity' } } },
          { $sort: { totalSold: -1 } },
          { $limit: 5 },
        ]),
        Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] }, isActive: true })
          .select('productId name stock lowStockThreshold')
          .lean(),
      ]);

      return {
        totalUsers,
        ordersByStatus: ordersByStatus.reduce((acc, o) => ({ ...acc, [o._id]: o.count }), {}),
        revenue: {
          today: revenueToday[0]?.revenue || 0,
          week: revenueWeek[0]?.revenue || 0,
          month: revenueMonth[0]?.revenue || 0,
          total: revenueTotal[0]?.revenue || 0,
        },
        topProducts,
        lowStockAlerts: lowStock,
      };
    });

    sendSuccess(res, { data: { stats } });
  } catch (error) {
    next(error);
  }
};

// ── Orders ─────────────────────────────────────────────────────────────────

export const adminGetAllOrders = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { status, userId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (userId) {
      const user = await User.findOne({ userId });
      if (user) filter.user = user._id;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'userId name email')
        .populate('payment', 'paymentId method status amount')
        .lean(),
      Order.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { orders: orders.map(({ _id, __v, ...rest }) => rest), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const adminGetOrderById = async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId })
      .populate('user', 'userId name email phone')
      .populate('payment')
      .lean();
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');
    const { _id, __v, ...rest } = order;
    sendSuccess(res, { data: { order: rest } });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, trackingNumber, estimatedDelivery, note } = req.body;

    const order = await Order.findOne({ orderId: req.params.orderId }).populate('user', 'name email');
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');

    order.status = status;
    order.statusHistory.push({ status, note });
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (estimatedDelivery) order.estimatedDelivery = new Date(estimatedDelivery);
    await order.save();

    await pushOrderStatusNotification(order, order.user);

    const emailMap = {
      [ORDER_STATUS.SHIPPED]: EMAIL_JOB_TYPES.ORDER_SHIPPED,
      [ORDER_STATUS.DELIVERED]: EMAIL_JOB_TYPES.ORDER_DELIVERED,
    };
    if (emailMap[status]) {
      await sendOrderEmail(emailMap[status], { user: order.user, order });
    }

    sendSuccess(res, { message: 'Order status updated', data: { status: order.status } });
  } catch (error) {
    next(error);
  }
};

// ── Users ──────────────────────────────────────────────────────────────────

export const adminGetUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { search } = req.query;
    const filter = {};
    if (search) filter.$or = [
      { name: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
    ];

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { users: users.map(sanitize), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const adminUpdateUser = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const updates = {};
    if (role) updates.role = role;
    if (isActive !== undefined) updates.isActive = isActive;

    const user = await User.findOneAndUpdate({ userId: req.params.userId }, updates, { new: true });
    if (!user) throw new ApiError(StatusCodes.NOT_FOUND, 'User not found');
    await cacheDel(CACHE_KEYS.USER(user.userId));
    sendSuccess(res, { message: 'User updated', data: { user: sanitize(user.toObject()) } });
  } catch (error) {
    next(error);
  }
};

// Re-export catalog/coupon/review admin functions
export { createCategory, updateCategory, deleteCategory };
export { createProduct, updateProduct, addProductImages, deleteProductImage, setProductStatus, deleteProduct };
export { createCoupon, updateCoupon, deleteCoupon, getAllCoupons };
export { moderateReview, deleteReview, getAllReviews };

export const adminGetProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { search, status } = req.query;
    const filter = {};
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { sku: new RegExp(search, 'i') }, { brand: new RegExp(search, 'i') }];
    if (status) filter.status = status;

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('category', 'name categoryId').lean(),
      Product.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { products: products.map(({ _id, __v, ...rest }) => rest), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};
