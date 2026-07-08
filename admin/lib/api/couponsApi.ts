import { apiClient } from './client';
import type { Coupon, Pagination } from '@/types';

export interface CouponPayload {
  code: string;
  type: 'percentage' | 'flat';
  value: number;
  validUntil: string;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  perUserLimit?: number;
  isActive?: boolean;
}

export const couponsApi = {
  list: (params: { page?: number; limit?: number }) =>
    apiClient.get<{ coupons: Coupon[]; pagination: Pagination }>(
      '/admin/coupons',
      { params },
    ),
  create: (payload: CouponPayload) =>
    apiClient.post<{ coupon: Coupon }>('/admin/coupons', payload),
  update: (couponId: string, payload: Partial<CouponPayload>) =>
    apiClient.patch<{ coupon: Coupon }>(`/admin/coupons/${couponId}`, payload),
  remove: (couponId: string) => apiClient.delete<null>(`/admin/coupons/${couponId}`),
};
