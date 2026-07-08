'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Users, Wallet, ShoppingBag, AlertTriangle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { statsApi } from '@/lib/api/statsApi';
import { StatCard } from '@/components/shared/StatCard';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatPrice } from '@/lib/utils/formatPrice';

const PIE_COLORS = ['#0f172a', '#334155', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => statsApi.getStats(),
  });

  const stats = data?.stats;
  const orderCount = stats
    ? Object.values(stats.ordersByStatus).reduce((a, b) => a + b, 0)
    : 0;

  const statusData = stats
    ? Object.entries(stats.ordersByStatus).map(([status, count]) => ({ status, count }))
    : [];

  const revenueData = stats
    ? [
        { label: 'Today', value: stats.revenue.today },
        { label: 'Week', value: stats.revenue.week },
        { label: 'Month', value: stats.revenue.month },
        { label: 'Total', value: stats.revenue.total },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your store performance" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        ) : (
          <>
            <StatCard label="Total Users" value={stats?.totalUsers ?? 0} icon={Users} />
            <StatCard
              label="Total Revenue"
              value={formatPrice(stats?.revenue.total)}
              icon={Wallet}
            />
            <StatCard label="Total Orders" value={orderCount} icon={ShoppingBag} />
            <StatCard
              label="Low Stock Alerts"
              value={stats?.lowStockAlerts.length ?? 0}
              icon={AlertTriangle}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Revenue Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatPrice(v)}
                    width={90}
                  />
                  <Tooltip formatter={(v) => formatPrice(Number(v))} />
                  <Bar dataKey="value" fill="#0f172a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Orders by Status</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : statusData.length === 0 ? (
              <EmptyState title="No order data" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Top Products</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : !stats?.topProducts.length ? (
              <EmptyState title="No sales yet" />
            ) : (
              <ul className="divide-y">
                {stats.topProducts.map((p) => (
                  <li key={p._id} className="flex items-center justify-between py-2 text-sm">
                    <span className="truncate">{p.name}</span>
                    <span className="text-muted-foreground">{p.totalSold} sold</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl shadow-sm border">
          <CardHeader>
            <CardTitle className="text-base">Low Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : !stats?.lowStockAlerts.length ? (
              <EmptyState title="Stock levels are healthy" />
            ) : (
              <ul className="divide-y">
                {stats.lowStockAlerts.map((a) => (
                  <li key={a.productId} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/products/${a.productId}`} className="truncate hover:underline">
                      {a.name}
                    </Link>
                    <span className="text-destructive font-medium">
                      {a.stock} / {a.lowStockThreshold}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
