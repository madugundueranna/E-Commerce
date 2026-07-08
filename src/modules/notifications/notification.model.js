import mongoose from 'mongoose';
import { generateNotificationId } from '../../utils/idGenerator.js';
import { NOTIFICATION_TYPE, NOTIFICATION_PRIORITY } from '../../common/Constants.js';

const notificationSchema = new mongoose.Schema(
  {
    notificationId: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true, default: NOTIFICATION_TYPE.SYSTEM },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    image: { type: String, default: null },
    referenceType: { type: String, default: null },
    referenceId: { type: String, default: null },
    priority: { type: String, enum: Object.values(NOTIFICATION_PRIORITY), default: NOTIFICATION_PRIORITY.NORMAL },
    isRead: { type: Boolean, default: false },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

// Compound indexes for efficient querying
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, type: 1, createdAt: -1 });

notificationSchema.pre('save', function (next) {
  if (!this.notificationId) this.notificationId = generateNotificationId();
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
