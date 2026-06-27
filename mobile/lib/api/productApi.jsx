import api from '../api';
export const getProducts = (params) => api.get('/products', { params }).then((r) => r.data);
export const searchProducts = (q, params) => api.get('/products/search', { params: { q, ...params } }).then((r) => r.data);
export const getFeaturedProducts = () => api.get('/products/featured').then((r) => r.data);
export const getProductBySlug = (slug) => api.get(`/products/slug/${slug}`).then((r) => r.data);
export const getProductById = (id) => api.get(`/products/${id}`).then((r) => r.data);
export const getProductReviews = (productId, params) => api.get(`/products/${productId}/reviews`, { params }).then((r) => r.data);
export const submitReview = (productId, body) => api.post(`/products/${productId}/reviews`, body).then((r) => r.data);
export const getProductsByCategory = (categoryId, params) => api.get(`/products/categories/${categoryId}`, { params }).then((r) => r.data);
