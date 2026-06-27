import { body } from 'express-validator';

export const addItemValidators = [
  body('productId').trim().notEmpty().withMessage('productId is required'),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be at least 1').toInt(),
];

export const updateItemValidators = [
  body('quantity').isInt({ min: 0 }).withMessage('quantity must be 0 or more').toInt(),
];

export const applyCouponValidators = [
  body('code').trim().toUpperCase().notEmpty().withMessage('Coupon code is required'),
];
