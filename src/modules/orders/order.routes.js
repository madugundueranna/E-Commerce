import { Router } from 'express';
import * as orderController from './order.controller.js';
import { placeOrderValidators, buyNowValidators, cancelOrderValidators, returnOrderValidators, listOrderValidators } from './order.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.post('/', placeOrderValidators, validate, orderController.placeOrder);
router.post('/buy-now', buyNowValidators, validate, orderController.buyNow);
router.get('/', listOrderValidators, validate, orderController.getOrders);
router.get('/:orderId', orderController.getOrderById);
router.post('/:orderId/cancel', cancelOrderValidators, validate, orderController.cancelOrder);
router.post('/:orderId/return', returnOrderValidators, validate, orderController.returnOrder);

export default router;
