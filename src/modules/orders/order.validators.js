import { body, query } from 'express-validator';

export const RETURN_REASONS = ['Damaged product', 'Defective product', 'Incorrect item', 'No longer needed', 'Better price available', 'Other'];

export const placeOrderValidators = [
  body('addressId').trim().notEmpty().withMessage('addressId is required'),
  body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('paymentMethod must be razorpay or cod'),
  body('couponCode').optional().trim().toUpperCase(),
];

export const cancelOrderValidators = [
  body('reason').optional().trim(),
];

export const returnOrderValidators = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Return reason is required')
    .isIn(RETURN_REASONS)
    .withMessage(`reason must be one of: ${RETURN_REASONS.join(', ')}`),
];

export const listOrderValidators = [
  query('status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'canceled', 'returned', 'refunded']).withMessage('Invalid status'),
  query('sort').optional().isIn(['createdAt_desc', 'createdAt_asc', 'total_desc', 'total_asc']).withMessage('Invalid sort'),
  query('fromDate').optional().isISO8601().withMessage('fromDate must be a valid ISO date').toDate(),
  query('toDate').optional().isISO8601().withMessage('toDate must be a valid ISO date').toDate(),
  query('minTotal').optional().isInt({ min: 0 }).withMessage('minTotal must be non-negative').toInt(),
  query('maxTotal').optional().isInt({ min: 0 }).withMessage('maxTotal must be non-negative').toInt(),
];
