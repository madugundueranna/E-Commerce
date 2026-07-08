'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import { Star, Trash2 } from 'lucide-react';
import { reviewsApi } from '@/lib/api/reviewsApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { PaginationControls } from '@/components/shared/PaginationControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FilterBar } from '@/components/shared/FilterBar';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Review } from '@/types';

export default function ReviewsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [approvedFilter, setApprovedFilter] = useState('all');
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', { page, approvedFilter }],
    queryFn: () =>
      reviewsApi.list({
        page,
        limit,
        isApproved: approvedFilter === 'all' ? undefined : approvedFilter === 'true',
      }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['reviews'] });

  const approveMutation = useMutation({
    mutationFn: ({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) =>
      reviewsApi.update(reviewId, isApproved),
    onMutate: async ({ reviewId, isApproved }) => {
      await queryClient.cancelQueries({ queryKey: ['reviews'] });
      const previous = queryClient.getQueriesData({ queryKey: ['reviews'] });
      queryClient.setQueriesData(
        { queryKey: ['reviews'] },
        (old: { reviews: Review[]; pagination: unknown } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            reviews: old.reviews.map((r) =>
              r.reviewId === reviewId ? { ...r, isApproved } : r,
            ),
          };
        },
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      context?.previous?.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error('Failed to update review');
    },
    onSettled: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (reviewId: string) => reviewsApi.remove(reviewId),
    onSuccess: () => {
      toast.success('Review deleted');
      invalidate();
    },
    onError: () => toast.error('Failed to delete review'),
  });

  const columns: ColumnDef<Review, unknown>[] = [
    { header: 'Product', cell: ({ row }) => row.original.product?.name ?? '-' },
    { header: 'User', cell: ({ row }) => row.original.user?.name ?? '-' },
    {
      header: 'Rating',
      cell: ({ row }) => (
        <div className="flex items-center gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i < row.original.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`}
            />
          ))}
        </div>
      ),
    },
    {
      header: 'Comment',
      cell: ({ row }) => (
        <div className="max-w-[280px]">
          {row.original.title && <p className="font-medium truncate">{row.original.title}</p>}
          <p className="text-sm text-muted-foreground truncate">{row.original.comment}</p>
        </div>
      ),
    },
    {
      header: 'Verified',
      cell: ({ row }) => <StatusBadge status={row.original.isVerifiedPurchase} />,
    },
    {
      header: 'Approved',
      cell: ({ row }) => (
        <Switch
          checked={row.original.isApproved}
          onCheckedChange={(v) =>
            approveMutation.mutate({ reviewId: row.original.reviewId, isApproved: v })
          }
        />
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="icon">
              <Trash2 className="h-4 w-4" />
            </Button>
          }
          title="Delete review"
          description="This review will be permanently deleted."
          onConfirm={() => deleteMutation.mutateAsync(row.original.reviewId)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Reviews" description="Moderate product reviews" />

      <FilterBar>
        <Select
          value={approvedFilter}
          onValueChange={(v) => {
            setApprovedFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Approval status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All reviews</SelectItem>
            <SelectItem value="true">Approved</SelectItem>
            <SelectItem value="false">Pending</SelectItem>
          </SelectContent>
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.reviews ?? []}
        isLoading={isLoading}
        emptyMessage="No reviews found"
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
