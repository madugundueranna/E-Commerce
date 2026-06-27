import { View, Text } from 'react-native';

export function formatPrice(paise) {
  if (!paise && paise !== 0) return '₹0.00';
  return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PriceText({ paise, compareAtPaise, size = 'base', className = '' }) {
  const sizeClass = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base';
  const discountPct = compareAtPaise && compareAtPaise > paise
    ? Math.round(((compareAtPaise - paise) / compareAtPaise) * 100) : null;
  return (
    <View className="flex-row items-center gap-2 flex-wrap">
      <Text className={`font-bold text-gray-900 ${sizeClass} ${className}`}>{formatPrice(paise)}</Text>
      {compareAtPaise && compareAtPaise > paise && (
        <Text className="text-gray-400 line-through text-sm">{formatPrice(compareAtPaise)}</Text>
      )}
      {discountPct && (
        <View className="bg-red-50 px-1.5 py-0.5 rounded">
          <Text className="text-red-500 text-xs font-semibold">{discountPct}% off</Text>
        </View>
      )}
    </View>
  );
}
