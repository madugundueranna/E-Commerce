import api from '../api';
export const getAddresses = () => api.get('/addresses').then((r) => r.data);
export const createAddress = (body) => api.post('/addresses', body).then((r) => r.data);
export const updateAddress = (id, body) => api.patch(`/addresses/${id}`, body).then((r) => r.data);
export const deleteAddress = (id) => api.delete(`/addresses/${id}`).then((r) => r.data);
export const setDefaultAddress = (id) => api.patch(`/addresses/${id}/default`).then((r) => r.data);
