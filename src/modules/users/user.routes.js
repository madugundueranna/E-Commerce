import { Router } from 'express';
import * as userController from './user.controller.js';
import { updateProfileValidators, changePasswordValidators } from './user.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';
import { uploadAvatar } from '../../middleware/upload.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', updateProfileValidators, validate, userController.updateMe);
router.post('/me/avatar', uploadAvatar, userController.updateAvatar);
router.patch('/me/change-password', changePasswordValidators, validate, userController.changePassword);

export default router;
