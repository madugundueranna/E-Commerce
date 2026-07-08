import { body, query } from 'express-validator';
import { CANCEL_REASONS } from '../../common/Constants.js';

export const RETURN_REASONS = ['Damaged product', 'Defective product', 'Incorrect item', 'No longer needed', 'Better price available', 'Other'];

export const placeOrderValidators = [
  body('addressId').trim().notEmpty().withMessage('addressId is required'),
  body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('paymentMethod must be razorpay or cod'),
  body('couponCode').optional().trim().toUpperCase(),
  // Razorpay payment proof — required when paymentMethod is 'razorpay', ignored for cod
  body('razorpayPaymentId').optional().trim(),
  body('razorpaySignature').optional().trim(),
  body('razorpayOrderId').optional().trim(),
];

export const cancelOrderValidators = [
  body('reason')
    .trim()
    .notEmpty().withMessage('Cancellation reason is required')
    .isLength({ min: 3 }).withMessage('reason must be at least 3 characters')
    .custom((value) => {
      const predefined = CANCEL_REASONS.filter((r) => r !== 'Other');
      if (predefined.includes(value)) return true;
      if (value.length >= 3) return true;
      throw new Error(`reason must be one of the allowed values or a custom reason of at least 3 characters`);
    }),
];

export const returnOrderValidators = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Return reason is required')
    .isIn(RETURN_REASONS)
    .withMessage(`reason must be one of: ${RETURN_REASONS.join(', ')}`),
];

export const buyNowValidators = [
  body('productId').trim().notEmpty().withMessage('productId is required'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('quantity must be 1–99').toInt(),
  body('variant').optional().isObject().withMessage('variant must be an object'),
  body('addressId').trim().notEmpty().withMessage('addressId is required'),
  body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('paymentMethod must be razorpay or cod'),
  body('razorpayPaymentId').optional().trim(),
  body('razorpaySignature').optional().trim(),
  body('razorpayOrderId').optional().trim(),
];

export const listOrderValidators = [
  query('status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'canceled', 'returned', 'refunded']).withMessage('Invalid status'),
  query('sort').optional().isIn(['createdAt_desc', 'createdAt_asc', 'total_desc', 'total_asc']).withMessage('Invalid sort'),
  query('fromDate').optional().isISO8601().withMessage('fromDate must be a valid ISO date').toDate(),
  query('toDate').optional().isISO8601().withMessage('toDate must be a valid ISO date').toDate(),
  query('minTotal').optional().isInt({ min: 0 }).withMessage('minTotal must be non-negative').toInt(),
  query('maxTotal').optional().isInt({ min: 0 }).withMessage('maxTotal must be non-negative').toInt(),
];
