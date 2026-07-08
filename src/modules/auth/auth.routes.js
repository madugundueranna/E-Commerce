import { Router } from 'express';
import * as authController from './auth.controller.js';
import { googleLogin } from './googleAuthcontroller.js';
import {
  registerValidators,
  loginValidators,
  otpValidators,
  resendOtpValidators,
  forgotPasswordValidators,
  resetPasswordValidators,
  googleLoginValidators,
} from './auth.validators.js';
import validate from '../../middleware/validate.middleware.js';

const router = Router();

router.post('/register', registerValidators, validate, authController.register);
router.post('/google', googleLoginValidators, validate, googleLogin);
router.post('/verify-otp', otpValidators, validate, authController.verifyOtp);
router.post('/resend-otp', resendOtpValidators, validate, authController.resendOtp);
router.post('/login', loginValidators, validate, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/forgot-password', forgotPasswordValidators, validate, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidators, validate, authController.resetPassword);

export default router;
