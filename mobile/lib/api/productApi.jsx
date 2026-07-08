import api from '../api';

export const getProducts = (params) =>
  api.get('/products', { params }).then((r) => r.data);

export const searchProducts = (q, params) =>
  api.get('/products/search', { params: { q, ...params } }).then((r) => r.data);

export const getFeaturedProducts = () =>
  api.get('/products/featured').then((r) => r.data);

export const getProductBySlug = (slug) =>
  api.get(`/products/slug/${slug}`).then((r) => r.data);

export const getProductById = (id) =>
  api.get(`/products/${id}`).then((r) => r.data);

export const getProductsByCategory = (categoryId, params) =>
  api.get(`/products/categories/${categoryId}`, { params }).then((r) => r.data);

export const searchAutocomplete = (q, limit = 10) =>
  api.get('/products/autocomplete', { params: { q, limit } }).then((r) => r.data);

export const getRelatedProducts = (productId) =>
  api.get(`/products/${productId}/related`).then((r) => r.data);

// ── Reviews ────────────────────────────────────────────────────────────────

export const getRatingSummary = (productId) =>
  api.get(`/products/${productId}/rating-summary`).then((r) => r.data);

export const getProductReviews = (productId, params) =>
  api.get(`/products/${productId}/reviews`, { params }).then((r) => r.data);

// FormData for image uploads — axios auto-sets multipart/form-data
export const submitReview = (productId, formData) =>
  api
    .post(`/products/${productId}/reviews`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);

export const updateReview = (productId, reviewId, formData) =>
  api
    .patch(`/products/${productId}/reviews/${reviewId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);

export const deleteReview = (productId, reviewId) =>
  api.delete(`/products/${productId}/reviews/${reviewId}`).then((r) => r.data);

export const markReviewHelpful = (productId, reviewId) =>
  api.post(`/products/${productId}/reviews/${reviewId}/helpful`).then((r) => r.data);
