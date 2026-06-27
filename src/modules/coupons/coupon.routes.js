import { Router } from 'express';
import { validateCoupon } from './coupon.controller.js';
import { validateCouponValidators } from './coupon.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/validate', authenticate, validateCouponValidators, validate, validateCoupon);

export default router;
