import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPrice } from './PriceText';
import QuantityStepper from './QuantityStepper';

export default function CartItemRow({ item, onUpdate, onRemove }) {
  const p = item.product || item;
  return (
    <View className="flex-row gap-3 py-4 border-b border-gray-100">
      <Image source={{ uri: p?.images?.[0]?.url || p?.image }} style={{ width: 80, height: 80, borderRadius: 12, backgroundColor: '#F3F4F6' }} resizeMode="cover" />
      <View className="flex-1 gap-1">
        <View className="flex-row items-start justify-between">
          <Text className="font-semibold text-gray-900 flex-1 pr-2 text-sm" numberOfLines={2}>{p?.name}</Text>
          <TouchableOpacity onPress={onRemove}><Ionicons name="close" size={18} color="#9CA3AF" /></TouchableOpacity>
        </View>
        <Text className="text-gray-900 font-bold">{formatPrice(item.price * item.quantity)}</Text>
        <QuantityStepper value={item.quantity} onDecrement={() => onUpdate(item.quantity - 1)} onIncrement={() => onUpdate(item.quantity + 1)} />
      </View>
    </View>
  );
}
