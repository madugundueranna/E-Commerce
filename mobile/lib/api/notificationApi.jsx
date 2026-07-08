import api from '../api';

export const getNotifications = (params) =>
  api.get('/notifications', { params }).then((r) => r.data);

export const getUnreadCount = () =>
  api.get('/notifications/unread-count').then((r) => r.data);

export const getRecent = () =>
  api.get('/notifications/recent').then((r) => r.data);

export const markAllRead = () =>
  api.patch('/notifications/read-all').then((r) => r.data);

export const markRead = (notificationId) =>
  api.patch(`/notifications/${notificationId}/read`).then((r) => r.data);

export const deleteNotification = (notificationId) =>
  api.delete(`/notifications/${notificationId}`).then((r) => r.data);

export const deleteAllNotifications = () =>
  api.delete('/notifications').then((r) => r.data);
