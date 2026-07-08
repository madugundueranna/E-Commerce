import { apiClient } from './client';
import type { Pagination, Review } from '@/types';

export interface ReviewsListParams {
  page?: number;
  limit?: number;
  isApproved?: boolean | 'all';
}

export const reviewsApi = {
  list: (params: ReviewsListParams) =>
    apiClient.get<{ reviews: Review[]; pagination: Pagination }>(
      '/admin/reviews',
      { params },
    ),
  update: (reviewId: string, isApproved: boolean) =>
    apiClient.patch<{ review: Review }>(`/admin/reviews/${reviewId}`, {
      isApproved,
    }),
  remove: (reviewId: string) => apiClient.delete<null>(`/admin/reviews/${reviewId}`),
};
