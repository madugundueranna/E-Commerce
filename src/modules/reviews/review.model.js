import mongoose from 'mongoose';
import { generateReviewId } from '../../utils/idGenerator.js';

const reviewSchema = new mongoose.Schema(
  {
    reviewId: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true },
    comment: { type: String, trim: true },
    images: [{ url: String, publicId: String }],
    isVerifiedPurchase: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
    helpfulCount: { type: Number, default: 0 },
    helpfulBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, rating: 1 });
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

reviewSchema.pre('save', function (next) {
  if (!this.reviewId) this.reviewId = generateReviewId();
  next();
});

const Review = mongoose.model('Review', reviewSchema);
export default Review;
