'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ordersApi } from '@/lib/api/ordersApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PriceText } from '@/components/shared/PriceText';
import { FormDialog } from '@/components/shared/FormDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ORDER_STATUSES, type OrderStatus } from '@/types';
import type { ApiErrorShape as ApiErr } from '@/lib/api/client';

const schema = z.object({
  status: z.enum(ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]),
  trackingNumber: z.string().optional(),
  estimatedDelivery: z.string().optional(),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => ordersApi.getById(orderId),
  });

  const order = data?.order;

  const { register, handleSubmit, watch, setValue } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: order
      ? {
          status: order.status,
          trackingNumber: order.trackingNumber ?? '',
          estimatedDelivery: order.estimatedDelivery
            ? order.estimatedDelivery.slice(0, 10)
            : '',
          note: '',
        }
      : undefined,
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => ordersApi.updateStatus(orderId, values),
    onSuccess: () => {
      toast.success('Order status updated');
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setDialogOpen(false);
    },
    onError: (err: ApiErr) => toast.error(err.message ?? 'Failed to update status'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order) {
    return <p className="text-muted-foreground">Order not found.</p>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.orderId}`}
        description={`Placed on ${new Date(order.createdAt).toLocaleString()}`}
        actions={
          <FormDialog
            trigger={<Button>Update status</Button>}
            title="Update order status"
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          >
            <form
              className="space-y-4"
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
            >
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={watch('status')}
                  onValueChange={(v) => setValue('status', v as OrderStatus)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s.replaceAll('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tracking number</Label>
                <Input {...register('trackingNumber')} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Estimated delivery</Label>
                <Input type="date" {...register('estimatedDelivery')} />
              </div>
              <div className="space-y-1.5">
                <Label>Note</Label>
                <Textarea {...register('note')} placeholder="Optional note" rows={3} />
              </div>
              <Button type="submit" className="w-full" disabled={mutation.isPending}>
                {mutation.isPending ? 'Updating...' : 'Update status'}
              </Button>
            </form>
          </FormDialog>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0">
                <div className="flex items-center gap-3 min-w-0">
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="h-12 w-12 rounded-md object-cover border" />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    {item.variant && (
                      <p className="text-xs text-muted-foreground">{item.variant}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                </div>
                <PriceText paise={item.price * item.quantity} className="font-medium" />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-xl shadow-sm border">
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusBadge status={order.status} />
              <div className="mt-4 space-y-3">
                {order.statusHistory?.map((h, i) => (
                  <div key={i} className="text-sm border-l-2 pl-3">
                    <p className="font-medium capitalize">{h.status.replaceAll('_', ' ')}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(h.timestamp).toLocaleString()}
                    </p>
                    {h.note && <p className="text-xs text-muted-foreground mt-0.5">{h.note}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl shadow-sm border">
            <CardHeader>
              <CardTitle className="text-base">Totals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <PriceText paise={order.subtotal} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <PriceText paise={order.discount} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <PriceText paise={order.tax} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <PriceText paise={order.shippingCharge} />
              </div>
              <div className="flex justify-between font-semibold pt-2 border-t">
                <span>Total</span>
                <PriceText paise={order.total} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Shipping address</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <p className="font-medium">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.phone}</p>
            <p>{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.pincode}
            </p>
            <p>{order.shippingAddress.country}</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Payment</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Method</span>
              <span className="capitalize">{order.payment?.method ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="capitalize">{order.payment?.status ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <PriceText paise={order.payment?.amount} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
