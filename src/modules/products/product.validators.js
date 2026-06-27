import { body, query } from 'express-validator';

export const createProductValidators = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').isMongoId().withMessage('Valid category ID is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number').toFloat(),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer').toInt(),
  body('sku').optional().trim().notEmpty().withMessage('SKU cannot be empty'),
];

export const updateProductValidators = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be non-negative').toFloat(),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be non-negative').toInt(),
  body('status').optional().isIn(['draft', 'published']).withMessage('Invalid status'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
];

export const productListValidators = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('rating').optional().isFloat({ min: 1, max: 5 }).toFloat(),
  query('inStock').optional().isBoolean().toBoolean(),
  query('sort')
    .optional()
    .isIn(['price_asc', 'price_desc', 'newest', 'rating', 'popularity'])
    .withMessage('Invalid sort option'),
];
