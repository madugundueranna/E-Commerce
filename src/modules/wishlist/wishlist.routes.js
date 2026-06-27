import { Router } from 'express';
import * as wishlistController from './wishlist.controller.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.get('/check/:productId', wishlistController.checkWishlist);
router.post('/:productId', wishlistController.addToWishlist);
router.delete('/:productId', wishlistController.removeFromWishlist);

export default router;
