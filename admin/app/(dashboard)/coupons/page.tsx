'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { couponsApi } from '@/lib/api/couponsApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { PaginationControls } from '@/components/shared/PaginationControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { FormDialog } from '@/components/shared/FormDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PriceText } from '@/components/shared/PriceText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiErrorShape } from '@/lib/api/client';
import type { Coupon } from '@/types';

const schema = z.object({
  code: z.string().min(1, 'Code is required'),
  type: z.enum(['percentage', 'flat']),
  value: z.coerce.number().min(0),
  validUntil: z.string().min(1, 'Valid until date is required'),
  minOrderAmount: z.coerce.number().optional(),
  maxDiscount: z.coerce.number().optional(),
  usageLimit: z.coerce.number().optional(),
  perUserLimit: z.coerce.number().optional(),
});
type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

export default function CouponsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Coupon | null>(null);
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['coupons', { page }],
    queryFn: () => couponsApi.list({ page, limit }),
  });

  const form = useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(schema) });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['coupons'] });

  const createMutation = useMutation({
    mutationFn: (values: FormValues) => couponsApi.create(values),
    onSuccess: () => {
      toast.success('Coupon created');
      invalidate();
      setDialogOpen(false);
      form.reset();
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to create coupon'),
  });

  const updateMutation = useMutation({
    mutationFn: (values: FormValues) => couponsApi.update(editTarget!.couponId, values),
    onSuccess: () => {
      toast.success('Coupon updated');
      invalidate();
      setEditTarget(null);
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to update coupon'),
  });

  const deleteMutation = useMutation({
    mutationFn: (couponId: string) => couponsApi.remove(couponId),
    onSuccess: () => {
      toast.success('Coupon deleted');
      invalidate();
    },
    onError: () => toast.error('Failed to delete coupon'),
  });

  const openCreate = () => {
    form.reset({
      code: '',
      type: 'percentage',
      value: 0,
      validUntil: '',
      minOrderAmount: 0,
      maxDiscount: undefined,
      usageLimit: undefined,
      perUserLimit: 1,
    });
    setDialogOpen(true);
  };

  const openEdit = (coupon: Coupon) => {
    setEditTarget(coupon);
    form.reset({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      validUntil: coupon.validUntil?.slice(0, 10),
      minOrderAmount: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscount,
      usageLimit: coupon.usageLimit,
      perUserLimit: coupon.perUserLimit,
    });
  };

  const columns: ColumnDef<Coupon, unknown>[] = [
    { accessorKey: 'code', header: 'Code' },
    { header: 'Type', cell: ({ row }) => <span className="capitalize">{row.original.type}</span> },
    {
      header: 'Value',
      cell: ({ row }) =>
        row.original.type === 'percentage' ? `${row.original.value}%` : (
          <PriceText paise={row.original.value} />
        ),
    },
    {
      header: 'Min order',
      cell: ({ row }) => <PriceText paise={row.original.minOrderAmount} />,
    },
    {
      header: 'Usage',
      cell: ({ row }) =>
        `${row.original.usedCount}${row.original.usageLimit ? ` / ${row.original.usageLimit}` : ''}`,
    },
    {
      header: 'Valid until',
      cell: ({ row }) => new Date(row.original.validUntil).toLocaleDateString(),
    },
    { header: 'Active', cell: ({ row }) => <StatusBadge status={row.original.isActive} /> },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row.original)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon">
                <Trash2 className="h-4 w-4" />
              </Button>
            }
            title="Delete coupon"
            description={`Delete coupon ${row.original.code}? This cannot be undone.`}
            onConfirm={() => deleteMutation.mutateAsync(row.original.couponId)}
          />
        </div>
      ),
    },
  ];

  const renderForm = (onSubmit: (v: FormValues) => void, pending: boolean) => (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Code</Label>
          <Input {...form.register('code')} placeholder="SAVE10" className="uppercase" />
        </div>
        <div className="space-y-1.5">
          <Label>Type</Label>
          <Select
            value={form.watch('type')}
            onValueChange={(v) => form.setValue('type', v as 'percentage' | 'flat')}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percentage">Percentage</SelectItem>
              <SelectItem value="flat">Flat</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Value</Label>
          <Input type="number" {...form.register('value')} />
        </div>
        <div className="space-y-1.5">
          <Label>Valid until</Label>
          <Input type="date" {...form.register('validUntil')} />
        </div>
        <div className="space-y-1.5">
          <Label>Min order (paise)</Label>
          <Input type="number" {...form.register('minOrderAmount')} />
        </div>
        <div className="space-y-1.5">
          <Label>Max discount (paise)</Label>
          <Input type="number" {...form.register('maxDiscount')} />
        </div>
        <div className="space-y-1.5">
          <Label>Usage limit</Label>
          <Input type="number" {...form.register('usageLimit')} />
        </div>
        <div className="space-y-1.5">
          <Label>Per-user limit</Label>
          <Input type="number" {...form.register('perUserLimit')} />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Saving...' : 'Save coupon'}
      </Button>
    </form>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Coupons"
        description="Manage discount coupons"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New coupon
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.coupons ?? []}
        isLoading={isLoading}
        emptyMessage="No coupons found"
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

      <FormDialog title="Create coupon" open={dialogOpen} onOpenChange={setDialogOpen}>
        {renderForm((v) => createMutation.mutate(v), createMutation.isPending)}
      </FormDialog>

      <FormDialog
        title="Edit coupon"
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        {renderForm((v) => updateMutation.mutate(v), updateMutation.isPending)}
      </FormDialog>
    </div>
  );
}
