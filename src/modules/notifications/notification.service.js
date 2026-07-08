import Notification from './notification.model.js';
import { generateNotificationId } from '../../utils/idGenerator.js';
import { NOTIFICATION_PRIORITY } from '../../common/Constants.js';

/**
 * Directly creates a notification in the database (bypasses queue).
 * Fails silently — never throws so it never breaks the calling flow.
 */
export const createNotification = async ({
  userId,
  type,
  title,
  body,
  image = null,
  referenceType = null,
  referenceId = null,
  priority = NOTIFICATION_PRIORITY.NORMAL,
  data = {},
}) => {
  try {
    await Notification.create({
      notificationId: generateNotificationId(),
      user: userId,
      type,
      title,
      body,
      image,
      referenceType,
      referenceId,
      priority,
      data,
    });
  } catch (err) {
    console.error('[Notification] Failed to create:', err.message);
  }
};

/**
 * Bulk-creates notifications for multiple users at once.
 */
export const createBulkNotifications = async (docs) => {
  try {
    const prepared = docs.map((d) => ({
      notificationId: generateNotificationId(),
      user: d.userId,
      type: d.type,
      title: d.title,
      body: d.body,
      image: d.image || null,
      referenceType: d.referenceType || null,
      referenceId: d.referenceId || null,
      priority: d.priority || NOTIFICATION_PRIORITY.NORMAL,
      data: d.data || {},
    }));
    if (prepared.length) await Notification.insertMany(prepared, { ordered: false });
  } catch (err) {
    console.error('[Notification] Bulk create failed:', err.message);
  }
};
