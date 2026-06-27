import { body } from 'express-validator';

export const createCategoryValidators = [
  body('name').trim().notEmpty().withMessage('Category name is required'),
  body('description').optional().trim(),
  body('parent').optional().isMongoId().withMessage('parent must be a valid ID'),
];

export const updateCategoryValidators = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('description').optional().trim(),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
];
