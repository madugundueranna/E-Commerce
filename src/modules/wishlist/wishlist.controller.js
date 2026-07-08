import Wishlist from './wishlist.model.js';
import Product from '../products/product.model.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

export const getWishlist = async (req, res, next) => {
  try {
    const items = await Wishlist.find({ user: req.user._id })
      .populate('product', 'productId name thumbnail price avgRating stock isActive')
      .sort({ createdAt: -1 })
      .lean();

    // Expose wishlistId; strip internal _id / __v
    const sanitized = items.map(({ _id, __v, ...rest }) => rest);
    sendSuccess(res, { data: { items: sanitized } });
  } catch (error) {
    next(error);
  }
};

export const addToWishlist = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId, isActive: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    // Use findOne + create so the pre-save hook runs and generates wishlistId.
    // findOneAndUpdate with upsert bypasses Mongoose middleware.
    const existing = await Wishlist.findOne({ user: req.user._id, product: product._id });
    if (!existing) {
      await Wishlist.create({ user: req.user._id, product: product._id });
    }

    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Added to wishlist' });
  } catch (error) {
    next(error);
  }
};

export const removeFromWishlist = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await Wishlist.deleteOne({ user: req.user._id, product: product._id });
    sendSuccess(res, { message: 'Removed from wishlist' });
  } catch (error) {
    next(error);
  }
};

export const checkWishlist = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    const entry = await Wishlist.findOne({ user: req.user._id, product: product._id })
      .select('wishlistId')
      .lean();
    sendSuccess(res, { data: { inWishlist: !!entry, wishlistId: entry?.wishlistId || null } });
  } catch (error) {
    next(error);
  }
};
