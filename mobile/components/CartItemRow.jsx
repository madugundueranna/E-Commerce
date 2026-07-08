import { View, Text, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { formatPrice } from './PriceText';

export default function CartItemRow({ item, onUpdate, onRemove }) {
  const unitPrice = item?.price || 0;
  const qty = item?.quantity || 1;
  const total = unitPrice * qty;

  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
      {/* Product image */}
      <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: '#F9FAFB' }}>
        <Image
          source={{ uri: item?.thumbnail }}
          style={{ width: 88, height: 88 }}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      </View>

      {/* Details */}
      <View style={{ flex: 1, gap: 4 }}>
        {/* Name row */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#111827', lineHeight: 18 }} numberOfLines={2}>
            {item?.name}
          </Text>
          <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="close" size={14} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Unit price */}
        <Text style={{ fontSize: 11, color: '#9CA3AF' }}>
          {formatPrice(unitPrice)} each
        </Text>

        {/* Price + qty stepper */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: '#111827' }}>
            {formatPrice(total)}
          </Text>

          {/* Stepper */}
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 20, overflow: 'hidden' }}>
            <TouchableOpacity
              onPress={() => qty > 1 ? onUpdate(qty - 1) : onRemove()}
              style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
              activeOpacity={0.7}
            >
              <MaterialIcons name={qty === 1 ? 'delete-outline' : 'remove'} size={16} color={qty === 1 ? '#EF4444' : '#374151'} />
            </TouchableOpacity>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#111827', minWidth: 22, textAlign: 'center' }}>
              {qty}
            </Text>
            <TouchableOpacity
              onPress={() => onUpdate(qty + 1)}
              style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
              activeOpacity={0.7}
            >
              <MaterialIcons name="add" size={16} color="#374151" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}
