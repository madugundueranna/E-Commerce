import api from '../api';
export const verifyPayment = (body) => api.post('/payments/verify', body).then((r) => r.data);
