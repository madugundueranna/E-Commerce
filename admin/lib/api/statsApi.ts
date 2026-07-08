import { apiClient } from './client';
import type { AdminStats } from '@/types';

export const statsApi = {
  getStats: () => apiClient.get<{ stats: AdminStats }>('/admin/stats'),
};
