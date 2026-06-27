import { body, param, query } from 'express-validator';

export const validateObjectId = (field) =>
  param(field).isMongoId().withMessage(`${field} must be a valid ID`);

export const validatePage = query('page')
  .optional()
  .isInt({ min: 1 })
  .withMessage('page must be a positive integer')
  .toInt();

export const validateLimit = query('limit')
  .optional()
  .isInt({ min: 1, max: 100 })
  .withMessage('limit must be between 1 and 100')
  .toInt();

export const validateEmail = body('email')
  .trim()
  .toLowerCase()
  .isEmail()
  .withMessage('Valid email is required');

export const validatePassword = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters')
  .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .withMessage('Password must contain uppercase, lowercase, and number');

export const validatePriceRange = [
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be non-negative').toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be non-negative').toFloat(),
];
