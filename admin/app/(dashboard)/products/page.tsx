'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { productsApi } from '@/lib/api/productsApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { FilterBar } from '@/components/shared/FilterBar';
import { SearchInput } from '@/components/shared/SearchInput';
import { DataTable } from '@/components/shared/DataTable';
import { PaginationControls } from '@/components/shared/PaginationControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PriceText } from '@/components/shared/PriceText';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Product } from '@/types';

const columns: ColumnDef<Product, unknown>[] = [
  {
    header: 'Product',
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        {row.original.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={row.original.thumbnail}
            alt=""
            className="h-10 w-10 rounded-md object-cover border"
          />
        ) : (
          <div className="h-10 w-10 rounded-md bg-muted" />
        )}
        <div className="min-w-0">
          <p className="font-medium truncate max-w-[200px]">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.sku ?? '-'}</p>
        </div>
      </div>
    ),
  },
  { header: 'Brand', cell: ({ row }) => row.original.brand ?? '-' },
  { header: 'Price', cell: ({ row }) => <PriceText paise={row.original.price} /> },
  {
    header: 'Stock',
    cell: ({ row }) => {
      const low =
        (row.original.lowStockThreshold ?? 0) > 0 &&
        row.original.stock <= (row.original.lowStockThreshold ?? 0);
      return (
        <span className={low ? 'text-destructive font-semibold' : ''}>
          {row.original.stock}
        </span>
      );
    },
  },
  {
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

export default function ProductsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['products', { page, search, status }],
    queryFn: () =>
      productsApi.list({
        page,
        limit,
        search: search || undefined,
        status: status === 'all' ? undefined : (status as never),
      }),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products"
        description="Manage your product catalog"
        actions={
          <Button asChild>
            <Link href="/products/new">
              <Plus className="h-4 w-4" /> New product
            </Link>
          </Button>
        }
      />

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search products"
        />
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="published">Published</SelectItem>
          </SelectContent>
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.products ?? []}
        isLoading={isLoading}
        emptyMessage="No products found"
        onRowClick={(row) => router.push(`/products/${row.productId}`)}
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
