import { Router } from 'express';
import { body } from 'express-validator';
import * as adminController from './admin.controller.js';
import authenticate from '../../middleware/auth.middleware.js';
import requireAdmin from '../../middleware/admin.middleware.js';
import validate from '../../middleware/validate.middleware.js';
import { uploadProductImages } from '../../middleware/upload.middleware.js';
import { createCategoryValidators, updateCategoryValidators } from '../categories/category.validators.js';
import { createProductValidators, updateProductValidators } from '../products/product.validators.js';
import { createCouponValidators, updateCouponValidators } from '../coupons/coupon.validators.js';

const router = Router();
router.use(authenticate, requireAdmin);

// Dashboard
router.get('/stats', adminController.getDashboardStats);

// Products
router.get('/products', adminController.adminGetProducts);
router.post('/products', uploadProductImages, createProductValidators, validate, adminController.createProduct);
router.patch('/products/:productId', updateProductValidators, validate, adminController.updateProduct);
router.post('/products/:productId/images', uploadProductImages, adminController.addProductImages);
router.delete('/products/:productId/images/:publicId', adminController.deleteProductImage);
router.patch('/products/:productId/publish', adminController.setProductStatus);
router.delete('/products/:productId', adminController.deleteProduct);

// Categories
router.post('/categories', createCategoryValidators, validate, adminController.createCategory);
router.patch('/categories/:categoryId', updateCategoryValidators, validate, adminController.updateCategory);
router.delete('/categories/:categoryId', adminController.deleteCategory);

// Orders
router.get('/orders', adminController.adminGetAllOrders);
router.get('/orders/:orderId', adminController.adminGetOrderById);
router.patch(
  '/orders/:orderId/status',
  [
    body('status')
      .isIn(['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'canceled', 'returned', 'refunded'])
      .withMessage('Invalid status'),
  ],
  validate,
  adminController.updateOrderStatus
);

// Coupons
router.get('/coupons', adminController.getAllCoupons);
router.post('/coupons', createCouponValidators, validate, adminController.createCoupon);
router.patch('/coupons/:couponId', updateCouponValidators, validate, adminController.updateCoupon);
router.delete('/coupons/:couponId', adminController.deleteCoupon);

// Users
router.get('/users', adminController.adminGetUsers);
router.patch(
  '/users/:userId',
  [
    body('role').optional().isIn(['user', 'admin']).withMessage('role must be user or admin'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  ],
  validate,
  adminController.adminUpdateUser
);

// Reviews
router.get('/reviews', adminController.getAllReviews);
router.patch(
  '/reviews/:reviewId',
  [body('isApproved').isBoolean().withMessage('isApproved must be boolean')],
  validate,
  adminController.moderateReview
);
router.delete('/reviews/:reviewId', adminController.deleteReview);

export default router;
