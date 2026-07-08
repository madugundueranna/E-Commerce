'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { ordersApi } from '@/lib/api/ordersApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { FilterBar } from '@/components/shared/FilterBar';
import { SearchInput } from '@/components/shared/SearchInput';
import { DataTable } from '@/components/shared/DataTable';
import { PaginationControls } from '@/components/shared/PaginationControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PriceText } from '@/components/shared/PriceText';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ORDER_STATUSES, Order } from '@/types';

const columns: ColumnDef<Order, unknown>[] = [
  { accessorKey: 'orderId', header: 'Order ID' },
  { header: 'Customer', cell: ({ row }) => row.original.user?.name ?? '—' },
  {
    header: 'Items',
    cell: ({ row }) => row.original.items?.length ?? 0,
  },
  {
    header: 'Total',
    cell: ({ row }) => <PriceText paise={row.original.total} />,
  },
  {
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    header: 'Placed',
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

export default function OrdersPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>('all');
  const [userId, setUserId] = useState('');
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['orders', { page, status, userId }],
    queryFn: () =>
      ordersApi.list({
        page,
        limit,
        status: status === 'all' ? undefined : (status as never),
        userId: userId || undefined,
      }),
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Orders" description="Manage and track customer orders" />

      <FilterBar>
        <SearchInput value={userId} onChange={(v) => { setUserId(v); setPage(1); }} placeholder="Filter by user ID" />
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s.replaceAll('_', ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.orders ?? []}
        isLoading={isLoading}
        emptyMessage="No orders found"
        onRowClick={(row) => router.push(`/orders/${row.orderId}`)}
      />

      {data?.pagination && (
        <PaginationControls
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
