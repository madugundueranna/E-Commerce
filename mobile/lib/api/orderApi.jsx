import api from '../api';
export const placeOrder = (body) => api.post('/orders', body).then((r) => r.data);
export const buyNowOrder = (body) => api.post('/orders/buy-now', body).then((r) => r.data);
export const getOrders = (params) => api.get('/orders', { params }).then((r) => r.data);
export const getOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data);
export const cancelOrder = (id, body) => api.post(`/orders/${id}/cancel`, body).then((r) => r.data);
export const returnOrder = (id, body) => api.post(`/orders/${id}/return`, body).then((r) => r.data);
