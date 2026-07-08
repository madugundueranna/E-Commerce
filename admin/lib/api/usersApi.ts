import { apiClient } from './client';
import type { Pagination, Role, User } from '@/types';

export interface UsersListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export const usersApi = {
  list: (params: UsersListParams) =>
    apiClient.get<{ users: User[]; pagination: Pagination }>('/admin/users', {
      params,
    }),
  update: (userId: string, payload: Partial<{ role: Role; isActive: boolean }>) =>
    apiClient.patch<{ user: User }>(`/admin/users/${userId}`, payload),
};
