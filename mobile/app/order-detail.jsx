import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../components/Header';
import Badge from '../components/Badge';
import OrderStatusTimeline from '../components/OrderStatusTimeline';
import BottomSheet from '../components/BottomSheet';
import { formatPrice } from '../components/PriceText';
import { getOrder, cancelOrder, returnOrder } from '../lib/api/orderApi';
import { showToast } from '../components/Toast';

const RETURN_REASONS = ['Damaged product', 'Defective product', 'Incorrect item', 'No longer needed', 'Better price available', 'Other'];

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [showReturn, setShowReturn] = useState(false);
  const [returnReason, setReturnReason] = useState('');

  const { data, isLoading } = useQuery({ queryKey: ['order', orderId], queryFn: () => getOrder(orderId), enabled: !!orderId });
  const order = data?.order || data;

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(orderId, {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', orderId] }); showToast('Order cancelled'); },
    onError: (err) => showToast(err.message || 'Cannot cancel', 'error'),
  });

  const returnMutation = useMutation({
    mutationFn: () => returnOrder(orderId, { reason: returnReason }),
    onSuccess: () => { setShowReturn(false); qc.invalidateQueries({ queryKey: ['order', orderId] }); showToast('Return requested'); },
    onError: (err) => showToast(err.message || 'Cannot return', 'error'),
  });

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;
  if (!order) return null;

  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const canReturn = order.status === 'delivered';

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="Order Details" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <View className="bg-white rounded-2xl p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View><Text className="text-gray-400 text-xs">Order ID</Text><Text className="font-bold text-gray-900">{order.orderId || order._id}</Text></View>
            <Badge status={order.status} />
          </View>
          <Text className="text-gray-400 text-xs">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        </View>
        <View className="bg-white rounded-2xl p-4">
          <Text className="font-bold text-gray-900 mb-4">Tracking</Text>
          <OrderStatusTimeline history={order.statusHistory || []} status={order.status} />
        </View>
        <View className="bg-white rounded-2xl p-4 gap-3">
          <Text className="font-bold text-gray-900">Items</Text>
          {(order.items || []).map((item, i) => (
            <View key={i} className="flex-row gap-3 border-b border-gray-100 pb-3">
              <Image source={{ uri: item.image || item.product?.images?.[0]?.url }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: '#F3F4F6' }} contentFit="cover" />
              <View className="flex-1"><Text className="font-semibold text-gray-900 text-sm" numberOfLines={2}>{item.name}</Text><Text className="text-gray-500 text-sm">Qty: {item.quantity}</Text><Text className="font-bold text-gray-900">{formatPrice(item.price * item.quantity)}</Text></View>
            </View>
          ))}
        </View>
        {order.shippingAddress && (
          <View className="bg-white rounded-2xl p-4 gap-1">
            <Text className="font-bold text-gray-900 mb-1">Delivery Address</Text>
            <Text className="text-gray-700 font-medium">{order.shippingAddress.fullName}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.addressLine1}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.city}, {order.shippingAddress.state}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.phone}</Text>
          </View>
        )}
        {order.total !== undefined && (
          <View className="bg-white rounded-2xl p-4 gap-2">
            <Text className="font-bold text-gray-900 mb-1">Payment Summary</Text>
            <View className="flex-row justify-between"><Text className="text-gray-500">Subtotal</Text><Text>{formatPrice(order.subtotal)}</Text></View>
            {order.discount > 0 && <View className="flex-row justify-between"><Text className="text-green-500">Discount</Text><Text className="text-green-500">-{formatPrice(order.discount)}</Text></View>}
            <View className="flex-row justify-between"><Text className="text-gray-500">GST (18%)</Text><Text>{formatPrice(order.tax)}</Text></View>
            <View className="h-px bg-gray-100 my-1" />
            <View className="flex-row justify-between"><Text className="font-bold text-gray-900">Total</Text><Text className="font-bold text-gray-900">{formatPrice(order.total)}</Text></View>
            {order.payment?.method && <Text className="text-gray-400 text-xs capitalize">Payment: {order.payment.method}</Text>}
          </View>
        )}
        {(canCancel || canReturn) && (
          <View className="gap-3">
            {canCancel && <TouchableOpacity onPress={() => Alert.alert('Cancel Order', 'Are you sure?', [{ text: 'No', style: 'cancel' }, { text: 'Yes, Cancel', style: 'destructive', onPress: () => cancelMutation.mutate() }])} className="border border-red-200 rounded-xl py-3 items-center"><Text className="text-red-500 font-semibold">Cancel Order</Text></TouchableOpacity>}
            {canReturn && <TouchableOpacity onPress={() => setShowReturn(true)} className="border border-gray-200 rounded-xl py-3 items-center"><Text className="text-gray-700 font-semibold">Request Return</Text></TouchableOpacity>}
          </View>
        )}
      </ScrollView>

      <BottomSheet visible={showReturn} onClose={() => setShowReturn(false)} title="Return Reason" snapHeight={0.5}>
        <View className="gap-2">
          {RETURN_REASONS.map((r) => (
            <TouchableOpacity key={r} onPress={() => setReturnReason(r)} className={`p-3 rounded-xl border ${returnReason === r ? 'border-black bg-gray-50' : 'border-gray-200'}`}>
              <Text className={returnReason === r ? 'font-semibold text-gray-900' : 'text-gray-700'}>{r}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => returnMutation.mutate()} disabled={!returnReason || returnMutation.isPending} className={`bg-black rounded-xl py-4 items-center mt-2 ${!returnReason ? 'opacity-40' : ''}`}>
            {returnMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Submit Return</Text>}
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </View>
  );
}
