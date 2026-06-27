import { Router } from 'express';
import * as notificationController from './notification.controller.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', notificationController.getNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:notificationId/read', notificationController.markOneRead);
router.delete('/:notificationId', notificationController.deleteNotification);
router.post('/push-tokens', notificationController.registerPushToken);
router.delete('/push-tokens', notificationController.unregisterPushToken);

export default router;
