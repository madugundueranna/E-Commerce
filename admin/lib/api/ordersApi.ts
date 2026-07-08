import { apiClient } from './client';
import type { Order, OrderStatus, Pagination } from '@/types';

export interface OrdersListParams {
  page?: number;
  limit?: number;
  status?: OrderStatus | 'all';
  userId?: string;
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  trackingNumber?: string;
  estimatedDelivery?: string;
  note?: string;
}

export const ordersApi = {
  list: (params: OrdersListParams) =>
    apiClient.get<{ orders: Order[]; pagination: Pagination }>('/admin/orders', {
      params,
    }),
  getById: (orderId: string) =>
    apiClient.get<{ order: Order }>(`/admin/orders/${orderId}`),
  updateStatus: (orderId: string, payload: UpdateOrderStatusPayload) =>
    apiClient.patch<{ status: OrderStatus }>(
      `/admin/orders/${orderId}/status`,
      payload,
    ),
};
