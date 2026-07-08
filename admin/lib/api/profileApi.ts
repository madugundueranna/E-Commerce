import { apiClient } from './client';
import type { AuthUser } from '@/types';

export const profileApi = {
  getMe: () => apiClient.get<{ user: AuthUser }>('/users/me'),

  updateProfile: (payload: { name?: string; phone?: string }) =>
    apiClient.patch<{ user: AuthUser }>('/users/me', payload),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => apiClient.patch<null>('/users/me/change-password', payload),
};
