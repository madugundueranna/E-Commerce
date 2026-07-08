import { body } from 'express-validator';

export const registerValidators = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
];

export const loginValidators = [
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

export const otpValidators = [
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
  body('code').trim().isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
];

export const googleLoginValidators = [
  body().custom((body) => {
    if (!body.idToken && !body.code) {
      throw new Error('Google idToken or authorization code is required');
    }
    if (body.code && !body.redirectUri) {
      throw new Error('redirectUri is required when signing in with an authorization code');
    }
    return true;
  }),
];

export const resendOtpValidators = [
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
];

export const forgotPasswordValidators = [
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
];

export const resetPasswordValidators = [
  body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
  body('code').trim().isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
];
