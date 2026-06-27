import api from '../api';
export const register = (body) => api.post('/auth/register', body).then((r) => r.data);
export const verifyOtp = (body) => api.post('/auth/verify-otp', body).then((r) => r.data);
export const resendOtp = (body) => api.post('/auth/resend-otp', body).then((r) => r.data);
export const login = (body) => api.post('/auth/login', body).then((r) => r.data);
export const refreshToken = (body) => api.post('/auth/refresh', body).then((r) => r.data);
export const logout = (body) => api.post('/auth/logout', body).then((r) => r.data);
export const forgotPassword = (body) => api.post('/auth/forgot-password', body).then((r) => r.data);
export const resetPassword = (body) => api.post('/auth/reset-password', body).then((r) => r.data);
