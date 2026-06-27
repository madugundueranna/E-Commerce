import { Router } from 'express';
import * as reviewController from './review.controller.js';
import { createReviewValidators } from './review.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';
import { uploadReviewImages } from '../../middleware/upload.middleware.js';

const router = Router();

// Public: product reviews — also mounted via product routes
router.get('/product/:productId', reviewController.getProductReviews);

// Auth: submit review
router.post(
  '/product/:productId',
  authenticate,
  uploadReviewImages,
  createReviewValidators,
  validate,
  reviewController.createReview
);

export default router;
