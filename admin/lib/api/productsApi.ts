import { apiClient } from './client';
import type { Pagination, Product, ProductStatus } from '@/types';

export interface ProductsListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductStatus | 'all';
}

export const productsApi = {
  list: (params: ProductsListParams) =>
    apiClient.get<{ products: Product[]; pagination: Pagination }>(
      '/admin/products',
      { params },
    ),
  getById: (productId: string) =>
    apiClient.get<{ product: Product }>(`/admin/products/${productId}`),
  create: (formData: FormData) =>
    apiClient.post<{ product: Product }>('/admin/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (productId: string, payload: Partial<Product>) =>
    apiClient.patch<{ product: Product }>(`/admin/products/${productId}`, payload),
  uploadImages: (productId: string, formData: FormData) =>
    apiClient.post<{ images: Product['images'] }>(
      `/admin/products/${productId}/images`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
  deleteImage: (productId: string, publicId: string) =>
    apiClient.delete<{ images: Product['images'] }>(
      `/admin/products/${productId}/images/${encodeURIComponent(publicId)}`,
    ),
  publish: (productId: string, status: 'draft' | 'published') =>
    apiClient.patch<{ status: string }>(`/admin/products/${productId}/publish`, {
      status,
    }),
  remove: (productId: string) =>
    apiClient.delete<null>(`/admin/products/${productId}`),
};
