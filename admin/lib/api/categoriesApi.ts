import { apiClient } from './client';
import type { Category } from '@/types';

export interface CategoryPayload {
  name: string;
  description?: string;
  parent?: string | null;
}

export const categoriesApi = {
  list: () => apiClient.get<{ categories: Category[] }>('/categories'),
  tree: () => apiClient.get<{ categories: Category[] }>('/categories/tree'),
  create: (payload: CategoryPayload) =>
    apiClient.post<{ category: Category }>('/admin/categories', payload),
  update: (categoryId: string, payload: Partial<CategoryPayload & { isActive: boolean }>) =>
    apiClient.patch<{ category: Category }>(
      `/admin/categories/${categoryId}`,
      payload,
    ),
  remove: (categoryId: string) =>
    apiClient.delete<null>(`/admin/categories/${categoryId}`),
};
