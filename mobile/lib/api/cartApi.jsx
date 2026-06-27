import api from '../api';
export const getCart = () => api.get('/cart').then((r) => r.data);
export const addToCart = (body) => api.post('/cart/items', body).then((r) => r.data);
export const updateCartItem = (productId, body) => api.patch(`/cart/items/${productId}`, body).then((r) => r.data);
export const removeCartItem = (productId) => api.delete(`/cart/items/${productId}`).then((r) => r.data);
export const clearCart = () => api.delete('/cart').then((r) => r.data);
export const applyCoupon = (body) => api.post('/cart/coupon', body).then((r) => r.data);
export const removeCoupon = () => api.delete('/cart/coupon').then((r) => r.data);
