import Review from './review.model.js';
import Product from '../products/product.model.js';
import Order from '../orders/order.model.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import { ORDER_STATUS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, helpfulBy, ...rest }) => rest;

const REVIEW_SORT_MAP = {
  most_recent:    { createdAt: -1 },
  highest_rating: { rating: -1, createdAt: -1 },
  lowest_rating:  { rating: 1,  createdAt: -1 },
  most_helpful:   { helpfulCount: -1, createdAt: -1 },
};

const updateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId, isApproved: true } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avgRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const ratingCount = stats[0]?.count || 0;
  await Product.findByIdAndUpdate(productId, { avgRating, ratingCount });
};

// ── Public: get paginated reviews for a product ────────────────────────────
export const getProductReviews = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const { page, limit, skip } = getOffsetPagination(req.query);
    const sort = REVIEW_SORT_MAP[req.query.sort] || REVIEW_SORT_MAP.most_recent;
    const filter = { product: product._id, isApproved: true };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('user', 'userId name avatar')
        .lean(),
      Review.countDocuments(filter),
    ]);

    sendSuccess(res, {
      data: { reviews: reviews.map(sanitize), pagination: buildPaginationMeta(total, page, limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Public: rating breakdown summary for a product ─────────────────────────
export const getRatingSummary = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const breakdown = await Review.aggregate([
      { $match: { product: product._id, isApproved: true } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]);

    const total = breakdown.reduce((s, b) => s + b.count, 0);
    const byRating = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    breakdown.forEach((b) => { byRating[b._id] = b.count; });

    sendSuccess(res, {
      data: {
        avgRating: product.avgRating,
        ratingCount: product.ratingCount,
        breakdown: byRating,
        total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Auth: submit a new review ──────────────────────────────────────────────
export const createReview = async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;

    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const existing = await Review.findOne({ user: req.user._id, product: product._id });
    if (existing) throw new ApiError(StatusCodes.CONFLICT, 'You have already reviewed this product');

    // Auto-detect a delivered order that contains this product
    const deliveredOrder = await Order.findOne({
      user: req.user._id,
      status: ORDER_STATUS.DELIVERED,
      'items.product': product._id,
    }).sort({ createdAt: -1 });

    const isVerifiedPurchase = !!deliveredOrder;
    const images = (req.files || []).map((f) => ({ url: f.path, publicId: f.filename }));

    const review = await Review.create({
      user: req.user._id,
      product: product._id,
      ...(deliveredOrder && { order: deliveredOrder._id }),
      rating,
      title,
      comment,
      images,
      isVerifiedPurchase,
    });

    await updateProductRating(product._id);
    sendSuccess(res, {
      statusCode: StatusCodes.CREATED,
      message: 'Review submitted',
      data: { review: sanitize(review.toObject()) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Auth: update own review ────────────────────────────────────────────────
export const updateReview = async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;

    const review = await Review.findOne({
      reviewId: req.params.reviewId,
      user: req.user._id,
    });
    if (!review) throw new ApiError(StatusCodes.NOT_FOUND, 'Review not found');

    if (rating !== undefined) review.rating = rating;
    if (title !== undefined) review.title = title;
    if (comment !== undefined) review.comment = comment;

    // Replace images if new ones were uploaded; otherwise keep existing
    const newImages = (req.files || []).map((f) => ({ url: f.path, publicId: f.filename }));
    if (newImages.length > 0) review.images = newImages;

    await review.save();
    await updateProductRating(review.product);

    sendSuccess(res, {
      message: 'Review updated',
      data: { review: sanitize(review.toObject()) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Auth: delete own review ────────────────────────────────────────────────
export const deleteReviewByUser = async (req, res, next) => {
  try {
    const review = await Review.findOneAndDelete({
      reviewId: req.params.reviewId,
      user: req.user._id,
    });
    if (!review) throw new ApiError(StatusCodes.NOT_FOUND, 'Review not found');

    await updateProductRating(review.product);
    sendSuccess(res, { message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};

// ── Auth: toggle helpful on a review ──────────────────────────────────────
export const markReviewHelpful = async (req, res, next) => {
  try {
    const review = await Review.findOne({ reviewId: req.params.reviewId });
    if (!review) throw new ApiError(StatusCodes.NOT_FOUND, 'Review not found');

    // Prevent the review author from marking their own review helpful
    if (review.user.toString() === req.user._id.toString()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'You cannot mark your own review as helpful');
    }

    const alreadyVoted = (review.helpfulBy || []).some(
      (id) => id.toString() === req.user._id.toString()
    );

    if (alreadyVoted) {
      await Review.updateOne(
        { _id: review._id },
        { $pull: { helpfulBy: req.user._id }, $inc: { helpfulCount: -1 } }
      );
    } else {
      await Review.updateOne(
        { _id: review._id },
        { $addToSet: { helpfulBy: req.user._id }, $inc: { helpfulCount: 1 } }
      );
    }

    sendSuccess(res, {
      message: alreadyVoted ? 'Helpful removed' : 'Marked as helpful',
      data: { helpful: !alreadyVoted, helpfulCount: review.helpfulCount + (alreadyVoted ? -1 : 1) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Admin: list all reviews ────────────────────────────────────────────────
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

    sendSuccess(res, {
      data: { reviews: reviews.map(sanitize), pagination: buildPaginationMeta(total, page, limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Admin: moderate (approve/hide) ────────────────────────────────────────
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
    sendSuccess(res, {
      message: `Review ${isApproved ? 'approved' : 'hidden'}`,
      data: { review: sanitize(review.toObject()) },
    });
  } catch (error) {
    next(error);
  }
};

// ── Admin: delete any review ───────────────────────────────────────────────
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
