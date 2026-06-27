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
    sendSuccess(res, { data: { items: items.map(({ _id, __v, ...rest }) => rest) } });
  } catch (error) {
    next(error);
  }
};

export const addToWishlist = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId, isActive: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    await Wishlist.findOneAndUpdate(
      { user: req.user._id, product: product._id },
      { user: req.user._id, product: product._id },
      { upsert: true, new: true }
    );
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
    const exists = await Wishlist.exists({ user: req.user._id, product: product._id });
    sendSuccess(res, { data: { inWishlist: !!exists } });
  } catch (error) {
    next(error);
  }
};
