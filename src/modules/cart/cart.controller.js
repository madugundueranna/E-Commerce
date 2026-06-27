import Cart from './cart.model.js';
import Product from '../products/product.model.js';
import Coupon from '../coupons/coupon.model.js';
import { cacheDel } from '../../services/cache.service.js';
import { CACHE_KEYS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('coupon');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

const invalidateCart = (userId) => cacheDel(CACHE_KEYS.CART(userId));

export const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'productId name thumbnail price stock isActive')
      .populate('coupon', 'code type value')
      .lean();

    if (!cart) return sendSuccess(res, { data: { cart: { items: [], subtotal: 0, discount: 0, tax: 0, total: 0 } } });
    const { _id, __v, ...rest } = cart;
    sendSuccess(res, { data: { cart: rest } });
  } catch (error) {
    next(error);
  }
};

export const addItem = async (req, res, next) => {
  try {
    const { productId, quantity, variant } = req.body;
    const product = await Product.findOne({ productId, isActive: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    if (product.stock < quantity) throw new ApiError(StatusCodes.BAD_REQUEST, `Only ${product.stock} units available`);

    const cart = await getOrCreateCart(req.user._id);
    const existingIdx = cart.items.findIndex((i) => i.product.toString() === product._id.toString());

    if (existingIdx >= 0) {
      const newQty = cart.items[existingIdx].quantity + quantity;
      if (product.stock < newQty) throw new ApiError(StatusCodes.BAD_REQUEST, `Only ${product.stock} units available`);
      cart.items[existingIdx].quantity = newQty;
    } else {
      cart.items.push({ product: product._id, quantity, price: product.price, variant });
    }

    const coupon = cart.coupon;
    cart.recalculate(coupon);
    await cart.save();
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Item added to cart', data: { itemCount: cart.items.length, total: cart.total } });
  } catch (error) {
    next(error);
  }
};

export const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await getOrCreateCart(req.user._id);

    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const idx = cart.items.findIndex((i) => i.product.toString() === product._id.toString());
    if (idx === -1) throw new ApiError(StatusCodes.NOT_FOUND, 'Item not in cart');

    if (quantity === 0) {
      cart.items.splice(idx, 1);
    } else {
      if (product.stock < quantity) throw new ApiError(StatusCodes.BAD_REQUEST, `Only ${product.stock} units available`);
      cart.items[idx].quantity = quantity;
    }

    const coupon = cart.coupon;
    cart.recalculate(coupon);
    await cart.save();
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Cart updated', data: { total: cart.total } });
  } catch (error) {
    next(error);
  }
};

export const removeItem = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((i) => i.product.toString() !== product._id.toString());
    cart.recalculate(cart.coupon);
    await cart.save();
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Item removed from cart' });
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], coupon: undefined, subtotal: 0, discount: 0, tax: 0, total: 0 });
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Cart cleared' });
  } catch (error) {
    next(error);
  }
};

export const applyCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon) throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid or expired coupon');
    if (coupon.validUntil < new Date()) throw new ApiError(StatusCodes.BAD_REQUEST, 'Coupon has expired');
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Coupon usage limit reached');
    }
    const userUsage = coupon.usedBy.filter((u) => u.user.toString() === req.user._id.toString()).length;
    if (userUsage >= coupon.perUserLimit) throw new ApiError(StatusCodes.BAD_REQUEST, 'You have already used this coupon');

    const cart = await getOrCreateCart(req.user._id);
    if (cart.items.length === 0) throw new ApiError(StatusCodes.BAD_REQUEST, 'Cart is empty');
    if (coupon.minOrderAmount && cart.subtotal < coupon.minOrderAmount) {
      throw new ApiError(StatusCodes.BAD_REQUEST, `Minimum order amount is ₹${(coupon.minOrderAmount / 100).toFixed(2)}`);
    }

    cart.coupon = coupon._id;
    cart.recalculate(coupon);
    await cart.save();
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Coupon applied', data: { discount: cart.discount, total: cart.total } });
  } catch (error) {
    next(error);
  }
};

export const removeCoupon = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.coupon = undefined;
    cart.recalculate(null);
    await cart.save();
    await invalidateCart(req.user.userId);
    sendSuccess(res, { message: 'Coupon removed', data: { total: cart.total } });
  } catch (error) {
    next(error);
  }
};
