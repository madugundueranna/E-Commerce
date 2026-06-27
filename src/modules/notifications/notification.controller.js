import Notification from './notification.model.js';
import { getCursorPagination } from '../../utils/pagination.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, ...rest }) => rest;

export const getNotifications = async (req, res, next) => {
  try {
    const { limit, cursor } = getCursorPagination(req.query);
    const filter = { user: req.user._id };
    if (cursor) filter._id = { $lt: cursor };

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, limit) : notifications;
    const nextCursor = hasMore ? items[items.length - 1]._id : null;

    sendSuccess(res, { data: { notifications: items.map(sanitize), hasMore, nextCursor } });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({ user: req.user._id, isRead: false });
    sendSuccess(res, { data: { count } });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    sendSuccess(res, { message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

export const markOneRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { notificationId: req.params.notificationId, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) throw new ApiError(StatusCodes.NOT_FOUND, 'Notification not found');
    sendSuccess(res, { message: 'Notification marked as read' });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndDelete({
      notificationId: req.params.notificationId,
      user: req.user._id,
    });
    if (!notification) throw new ApiError(StatusCodes.NOT_FOUND, 'Notification not found');
    sendSuccess(res, { message: 'Notification deleted' });
  } catch (error) {
    next(error);
  }
};

export const registerPushToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) throw new ApiError(StatusCodes.BAD_REQUEST, 'Push token is required');
    sendSuccess(res, { message: 'Push token registered', data: { token } });
  } catch (error) {
    next(error);
  }
};

export const unregisterPushToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) throw new ApiError(StatusCodes.BAD_REQUEST, 'Push token is required');
    sendSuccess(res, { message: 'Push token unregistered' });
  } catch (error) {
    next(error);
  }
};
