import Coupon from './coupon.model.js';
import Cart from '../cart/cart.model.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, usedBy, ...rest }) => rest;

export const validateCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;

    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon || coupon.validUntil < new Date()) {
      return sendSuccess(res, { data: { valid: false, message: 'Invalid or expired coupon' } });
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return sendSuccess(res, { data: { valid: false, message: 'Coupon usage limit reached' } });
    }
    const userUsage = coupon.usedBy.filter((u) => u.user.toString() === req.user._id.toString()).length;
    if (userUsage >= coupon.perUserLimit) {
      return sendSuccess(res, { data: { valid: false, message: 'You have already used this coupon' } });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return sendSuccess(res, { data: { valid: false, message: 'Cart is empty' } });
    }
    if (coupon.minOrderAmount && cart.subtotal < coupon.minOrderAmount) {
      return sendSuccess(res, {
        data: { valid: false, message: `Minimum order amount is ₹${(coupon.minOrderAmount / 100).toFixed(2)}` },
      });
    }

    let discount;
    if (coupon.type === 'percentage') {
      discount = Math.round(cart.subtotal * (coupon.value / 100));
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    } else {
      discount = coupon.value;
    }

    sendSuccess(res, {
      data: {
        valid: true,
        discount,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        message: `Coupon applied! You save ₹${(discount / 100).toFixed(2)}`,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCoupons = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const [coupons, total] = await Promise.all([
      Coupon.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Coupon.countDocuments(),
    ]);
    sendSuccess(res, { data: { coupons: coupons.map(sanitize), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Coupon created', data: { coupon: sanitize(coupon.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findOneAndUpdate({ couponId: req.params.couponId }, req.body, { new: true, runValidators: true });
    if (!coupon) throw new ApiError(StatusCodes.NOT_FOUND, 'Coupon not found');
    sendSuccess(res, { message: 'Coupon updated', data: { coupon: sanitize(coupon.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findOneAndDelete({ couponId: req.params.couponId });
    if (!coupon) throw new ApiError(StatusCodes.NOT_FOUND, 'Coupon not found');
    sendSuccess(res, { message: 'Coupon deleted' });
  } catch (error) {
    next(error);
  }
};
