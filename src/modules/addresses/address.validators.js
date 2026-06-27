import { body } from 'express-validator';

export const addressValidators = [
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('phone').matches(/^\d{10}$/).withMessage('Valid 10-digit phone is required'),
  body('addressLine1').trim().notEmpty().withMessage('Address line 1 is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode').matches(/^\d{6}$/).withMessage('Valid 6-digit pincode is required'),
  body('type').optional().isIn(['home', 'work', 'other']).withMessage('Type must be home, work, or other'),
];

export const updateAddressValidators = [
  body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
  body('phone').optional().matches(/^\d{10}$/).withMessage('Valid 10-digit phone is required'),
  body('addressLine1').optional().trim().notEmpty().withMessage('Address line 1 cannot be empty'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
  body('pincode').optional().matches(/^\d{6}$/).withMessage('Valid 6-digit pincode is required'),
  body('type').optional().isIn(['home', 'work', 'other']).withMessage('Type must be home, work, or other'),
];
