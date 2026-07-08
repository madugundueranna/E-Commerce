import { apiClient } from './client';
import type { LoginResponse } from '@/types';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { email, password }),
  refresh: (refreshToken: string) =>
    apiClient.post<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      refreshToken,
    }),
  logout: (refreshToken: string) =>
    apiClient.post<null>('/auth/logout', { refreshToken }),
};
