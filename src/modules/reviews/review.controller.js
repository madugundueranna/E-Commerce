import Review from './review.model.js';
import Product from '../products/product.model.js';
import Order from '../orders/order.model.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import { ORDER_STATUS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, ...rest }) => rest;

const updateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId, isApproved: true } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avgRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const ratingCount = stats[0]?.count || 0;
  await Product.findByIdAndUpdate(productId, { avgRating, ratingCount });
};

export const getProductReviews = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const { page, limit, skip } = getOffsetPagination(req.query);
    const filter = { product: product._id, isApproved: true };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'userId name avatar')
        .lean(),
      Review.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { reviews: reviews.map(sanitize), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const createReview = async (req, res, next) => {
  try {
    const { rating, title, comment, orderId } = req.body;

    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const order = await Order.findOne({ orderId, user: req.user._id });
    if (!order) throw new ApiError(StatusCodes.NOT_FOUND, 'Order not found');

    const hasProduct = order.items.some((i) => i.product.toString() === product._id.toString());
    if (!hasProduct) throw new ApiError(StatusCodes.BAD_REQUEST, 'This product is not in the specified order');

    const isVerifiedPurchase = order.status === ORDER_STATUS.DELIVERED;
    const images = (req.files || []).map((f) => ({ url: f.path, publicId: f.filename }));

    const existing = await Review.findOne({ user: req.user._id, product: product._id });
    if (existing) throw new ApiError(StatusCodes.CONFLICT, 'You have already reviewed this product');

    const review = await Review.create({
      user: req.user._id,
      product: product._id,
      order: order._id,
      rating,
      title,
      comment,
      images,
      isVerifiedPurchase,
    });

    await updateProductRating(product._id);
    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Review submitted', data: { review: sanitize(review.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const getAllReviews = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const filter = {};
    if (req.query.isApproved !== undefined) filter.isApproved = req.query.isApproved === 'true';

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'userId name')
        .populate('product', 'productId name')
        .lean(),
      Review.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { reviews: reviews.map(sanitize), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const moderateReview = async (req, res, next) => {
  try {
    const { isApproved } = req.body;
    const review = await Review.findOneAndUpdate(
      { reviewId: req.params.reviewId },
      { isApproved },
      { new: true }
    );
    if (!review) throw new ApiError(StatusCodes.NOT_FOUND, 'Review not found');
    await updateProductRating(review.product);
    sendSuccess(res, { message: `Review ${isApproved ? 'approved' : 'hidden'}`, data: { review: sanitize(review.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findOneAndDelete({ reviewId: req.params.reviewId });
    if (!review) throw new ApiError(StatusCodes.NOT_FOUND, 'Review not found');
    await updateProductRating(review.product);
    sendSuccess(res, { message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};
