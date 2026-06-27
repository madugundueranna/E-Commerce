import { Router } from 'express';
import * as cartController from './cart.controller.js';
import { addItemValidators, updateItemValidators, applyCouponValidators } from './cart.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', cartController.getCart);
router.post('/items', addItemValidators, validate, cartController.addItem);
router.patch('/items/:productId', updateItemValidators, validate, cartController.updateItem);
router.delete('/items/:productId', cartController.removeItem);
router.delete('/', cartController.clearCart);
router.post('/coupon', applyCouponValidators, validate, cartController.applyCoupon);
router.delete('/coupon', cartController.removeCoupon);

export default router;
