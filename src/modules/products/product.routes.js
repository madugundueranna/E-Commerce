import { Router } from 'express';
import * as productController from './product.controller.js';
import {
  getProductReviews,
  getRatingSummary,
  createReview,
  updateReview,
  deleteReviewByUser,
  markReviewHelpful,
} from '../reviews/review.controller.js';
import { createReviewValidators, updateReviewValidators } from '../reviews/review.validators.js';
import { productListValidators } from './product.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';
import { uploadReviewImages } from '../../middleware/upload.middleware.js';

const router = Router();

// ── Public catalogue routes ────────────────────────────────────────────────
router.get('/', productListValidators, validate, productController.listProducts);
router.get('/search', productController.searchProducts);
router.get('/autocomplete', productController.autocomplete);
router.get('/featured', productController.getFeaturedProducts);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/categories/:categoryId', productController.getProductsByCategory);

// ── Per-product sub-resources ──────────────────────────────────────────────
router.get('/:productId/related', productController.getRelatedProducts);
router.get('/:productId/rating-summary', getRatingSummary);

// Reviews
router.get('/:productId/reviews', getProductReviews);
router.post('/:productId/reviews', authenticate, uploadReviewImages, createReviewValidators, validate, createReview);
router.patch('/:productId/reviews/:reviewId', authenticate, uploadReviewImages, updateReviewValidators, validate, updateReview);
router.delete('/:productId/reviews/:reviewId', authenticate, deleteReviewByUser);
router.post('/:productId/reviews/:reviewId/helpful', authenticate, markReviewHelpful);

// ── Single product by productId (keep last to avoid shadowing sub-routes) ──
router.get('/:productId', productController.getProductById);

export default router;
