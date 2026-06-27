import { body } from 'express-validator';

export const createCouponValidators = [
  body('code').trim().toUpperCase().notEmpty().withMessage('Coupon code is required'),
  body('type').isIn(['percentage', 'flat']).withMessage('type must be percentage or flat'),
  body('value').isFloat({ min: 0 }).withMessage('value must be non-negative').toFloat(),
  body('validUntil').isISO8601().withMessage('validUntil must be a valid date').toDate(),
  body('minOrderAmount').optional().isFloat({ min: 0 }).toFloat(),
  body('maxDiscount').optional().isFloat({ min: 0 }).toFloat(),
  body('usageLimit').optional().isInt({ min: 1 }).toInt(),
  body('perUserLimit').optional().isInt({ min: 1 }).toInt(),
];

export const updateCouponValidators = [
  body('value').optional().isFloat({ min: 0 }).toFloat(),
  body('validUntil').optional().isISO8601().toDate(),
  body('isActive').optional().isBoolean(),
  body('usageLimit').optional().isInt({ min: 1 }).toInt(),
];

export const validateCouponValidators = [
  body('code').trim().toUpperCase().notEmpty().withMessage('Coupon code is required'),
];
