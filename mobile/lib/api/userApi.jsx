import api from '../api';
export const getMe = () => api.get('/users/me').then((r) => r.data);
export const updateMe = (body) => api.patch('/users/me', body).then((r) => r.data);
export const uploadAvatar = (formData) => api.post('/users/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
export const changePassword = (body) => api.patch('/users/me/change-password', body).then((r) => r.data);
