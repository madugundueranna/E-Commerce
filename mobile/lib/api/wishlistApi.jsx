import api from '../api';
export const getWishlist = () => api.get('/wishlist').then((r) => r.data);
export const addToWishlist = (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data);
export const removeFromWishlist = (productId) => api.delete(`/wishlist/${productId}`).then((r) => r.data);
export const checkWishlist = (productId) => api.get(`/wishlist/check/${productId}`).then((r) => r.data);
