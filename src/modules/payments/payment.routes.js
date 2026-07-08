import { Router } from 'express';
import { body } from 'express-validator';
import { initiateRazorpayOrder, verifyPayment } from './payment.controller.js';
import { razorpayWebhook } from './webhook.controller.js';
import authenticate from '../../middleware/auth.middleware.js';
import validate from '../../middleware/validate.middleware.js';

const router = Router();

// Step 1 of online checkout: get a Razorpay orderId before opening the payment sheet
router.post('/razorpay/initiate', authenticate, initiateRazorpayOrder);

// Legacy verify endpoint (kept for webhook fallback / manual reconciliation)
router.post(
  '/verify',
  authenticate,
  [
    body('razorpayOrderId').notEmpty().withMessage('razorpayOrderId is required'),
    body('razorpayPaymentId').notEmpty().withMessage('razorpayPaymentId is required'),
    body('razorpaySignature').notEmpty().withMessage('razorpaySignature is required'),
  ],
  validate,
  verifyPayment
);

router.post('/webhook/razorpay', razorpayWebhook);

export default router;
