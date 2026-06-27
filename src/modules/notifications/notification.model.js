import mongoose from 'mongoose';
import { generateNotificationId } from '../../utils/idGenerator.js';
import { NOTIFICATION_TYPE } from '../../common/Constants.js';

const notificationSchema = new mongoose.Schema(
  {
    notificationId: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

notificationSchema.pre('save', function (next) {
  if (!this.notificationId) this.notificationId = generateNotificationId();
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
