export function formatPrice(paise: number | undefined | null): string {
  const value = ((paise ?? 0) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `₹${value}`;
}
