import { View, Text } from 'react-native';

const STYLES = {
  pending:          { bg: '#FEF3C7', text: '#D97706' },
  confirmed:        { bg: '#EFF6FF', text: '#2563EB' },
  processing:       { bg: '#F5F3FF', text: '#7C3AED' },
  shipped:          { bg: '#EEF2FF', text: '#4338CA' },
  out_for_delivery: { bg: '#ECFEFF', text: '#0891B2' },
  delivered:        { bg: '#DCFCE7', text: '#16A34A' },
  canceled:         { bg: '#FEE2E2', text: '#DC2626' },
  returned:         { bg: '#FFF7ED', text: '#EA580C' },
  refunded:         { bg: '#F3F4F6', text: '#4B5563' },
};
const LABELS = { out_for_delivery: 'Out for Delivery' };

export default function Badge({ status }) {
  const s = STYLES[status] || { bg: '#F3F4F6', text: '#4B5563' };
  const label = LABELS[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : '');
  return (
    <View style={{ backgroundColor: s.bg }} className="px-3 py-1 rounded-full self-start">
      <Text style={{ color: s.text }} className="text-xs font-semibold">{label}</Text>
    </View>
  );
}
