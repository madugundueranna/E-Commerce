import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
  processing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  shipped: 'bg-purple-100 text-purple-800 border-purple-200',
  out_for_delivery: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  canceled: 'bg-red-100 text-red-800 border-red-200',
  returned: 'bg-orange-100 text-orange-800 border-orange-200',
  refunded: 'bg-slate-100 text-slate-800 border-slate-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  published: 'bg-green-100 text-green-800 border-green-200',
  true: 'bg-green-100 text-green-800 border-green-200',
  false: 'bg-slate-100 text-slate-700 border-slate-200',
  admin: 'bg-black text-white border-black',
  user: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({ status }: { status: string | boolean }) {
  const key = String(status);
  const label = key.replaceAll('_', ' ');
  return (
    <Badge
      variant="outline"
      className={cn('capitalize font-medium', STATUS_STYLES[key] ?? 'bg-slate-100 text-slate-700')}
    >
      {label}
    </Badge>
  );
}
