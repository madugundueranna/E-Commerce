import { Router } from 'express';
import * as productController from './product.controller.js';
import { getProductReviews, createReview } from '../reviews/review.controller.js';
import { createReviewValidators } from '../reviews/review.validators.js';
import { productListValidators } from './product.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';
import { uploadReviewImages } from '../../middleware/upload.middleware.js';

const router = Router();

router.get('/', productListValidators, validate, productController.listProducts);
router.get('/search', productController.searchProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/categories/:categoryId', productController.getProductsByCategory);
router.get('/:productId/reviews', getProductReviews);
router.post('/:productId/reviews', authenticate, uploadReviewImages, createReviewValidators, validate, createReview);
router.get('/:productId', productController.getProductById);

export default router;
