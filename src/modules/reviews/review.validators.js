import { body } from 'express-validator';

export const createReviewValidators = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
body('title').optional().trim().isLength({ max: 100 }).withMessage('Title max 100 characters'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment max 1000 characters'),
];

export const updateReviewValidators = [
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
  body('title').optional().trim().isLength({ max: 100 }).withMessage('Title max 100 characters'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment max 1000 characters'),
];
