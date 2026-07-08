import { formatPrice } from '@/lib/utils/formatPrice';
import { cn } from '@/lib/utils';

export function PriceText({
  paise,
  className,
}: {
  paise: number | undefined | null;
  className?: string;
}) {
  return <span className={cn('tabular-nums', className)}>{formatPrice(paise)}</span>;
}
