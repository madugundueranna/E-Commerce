import { Router } from 'express';
import * as notificationController from './notification.controller.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/recent', notificationController.getRecent);
router.get('/unread-count', notificationController.getUnreadCount);
router.get('/', notificationController.getNotifications);

router.patch('/read-all', notificationController.markAllRead);
router.patch('/:notificationId/read', notificationController.markOneRead);

router.delete('/push-tokens', notificationController.unregisterPushToken);
router.delete('/:notificationId', notificationController.deleteNotification);
router.delete('/', notificationController.deleteAllNotifications);

router.post('/push-tokens', notificationController.registerPushToken);

export default router;
