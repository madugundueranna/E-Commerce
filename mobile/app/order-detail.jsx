import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Header from '../components/Header';
import Badge from '../components/Badge';
import OrderStatusTimeline from '../components/OrderStatusTimeline';
import BottomSheet from '../components/BottomSheet';
import { formatPrice } from '../components/PriceText';
import { getOrder, cancelOrder, returnOrder } from '../lib/api/orderApi';
import { showToast } from '../components/Toast';

const RETURN_REASONS = ['Damaged product', 'Defective product', 'Incorrect item', 'No longer needed', 'Better price available', 'Other'];

const CANCEL_REASONS = [
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery is taking too long',
  'Changed my mind',
  'Wrong product selected',
  'Ordered the wrong quantity',
  'Shipping charges are too high',
  'Payment issue',
  'Need to change the delivery address',
  'Product no longer needed',
  'Other',
];

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const [showReturn, setShowReturn] = useState(false);
  const [returnReason, setReturnReason] = useState('');

  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [customCancelReason, setCustomCancelReason] = useState('');

  const { data, isLoading } = useQuery({ queryKey: ['order', orderId], queryFn: () => getOrder(orderId), enabled: !!orderId });
  const order = data?.order || data;

  const finalCancelReason = cancelReason === 'Other' ? customCancelReason.trim() : cancelReason;
  const cancelReasonValid = cancelReason !== '' && (cancelReason !== 'Other' || customCancelReason.trim().length >= 3);

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(orderId, { reason: finalCancelReason }),
    onSuccess: () => {
      setShowCancel(false);
      setCancelReason('');
      setCustomCancelReason('');
      qc.invalidateQueries({ queryKey: ['order', orderId] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      showToast('Order cancelled');
    },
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
        {/* Order ID + status */}
        <View className="bg-white rounded-2xl p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View><Text className="text-gray-400 text-xs">Order ID</Text><Text className="font-bold text-gray-900">{order.orderId || order._id}</Text></View>
            <Badge status={order.status} />
          </View>
          <Text className="text-gray-400 text-xs">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        </View>

        {/* Cancellation reason banner */}
        {order.status === 'canceled' && order.cancelReason && (
          <View style={{ backgroundColor: '#FEF2F2', borderRadius: 16, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <MaterialIcons name="cancel" size={20} color="#EF4444" style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: '#991B1B', fontSize: 13, marginBottom: 2 }}>Order Cancelled</Text>
              <Text style={{ color: '#B91C1C', fontSize: 13 }}>{order.cancelReason}</Text>
            </View>
          </View>
        )}

        {/* Tracking */}
        <View className="bg-white rounded-2xl p-4">
          <Text className="font-bold text-gray-900 mb-4">Tracking</Text>
          <OrderStatusTimeline history={order.statusHistory || []} status={order.status} />
        </View>

        {/* Items */}
        <View className="bg-white rounded-2xl p-4 gap-3">
          <Text className="font-bold text-gray-900">Items</Text>
          {(order.items || []).map((item, i) => (
            <View key={item.productId || item._id || String(i)} className="flex-row gap-3 border-b border-gray-100 pb-3">
              <Image source={{ uri: item.image || item.product?.images?.[0]?.url }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: '#F3F4F6' }} contentFit="cover" />
              <View className="flex-1"><Text className="font-semibold text-gray-900 text-sm" numberOfLines={2}>{item.name}</Text><Text className="text-gray-500 text-sm">Qty: {item.quantity}</Text><Text className="font-bold text-gray-900">{formatPrice(item.price * item.quantity)}</Text></View>
            </View>
          ))}
        </View>

        {/* Delivery Address */}
        {order.shippingAddress && (
          <View className="bg-white rounded-2xl p-4 gap-1">
            <Text className="font-bold text-gray-900 mb-1">Delivery Address</Text>
            <Text className="text-gray-700 font-medium">{order.shippingAddress.fullName}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.addressLine1}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.city}, {order.shippingAddress.state}</Text>
            <Text className="text-gray-500 text-sm">{order.shippingAddress.phone}</Text>
          </View>
        )}

        {/* Payment Summary */}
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

        {/* Action Buttons */}
        {(canCancel || canReturn) && (
          <View className="gap-3">
            {canCancel && (
              <TouchableOpacity
                onPress={() => { setCancelReason(''); setCustomCancelReason(''); setShowCancel(true); }}
                className="border border-red-200 rounded-xl py-3 items-center"
              >
                <Text className="text-red-500 font-semibold">Cancel Order</Text>
              </TouchableOpacity>
            )}
            {canReturn && (
              <TouchableOpacity onPress={() => setShowReturn(true)} className="border border-gray-200 rounded-xl py-3 items-center">
                <Text className="text-gray-700 font-semibold">Request Return</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Cancel Reason Bottom Sheet */}
      <BottomSheet visible={showCancel} onClose={() => setShowCancel(false)} title="Why do you want to cancel?" snapHeight={0.85}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
          {CANCEL_REASONS.map((reason) => (
            <TouchableOpacity
              key={reason}
              onPress={() => { setCancelReason(reason); if (reason !== 'Other') setCustomCancelReason(''); }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: cancelReason === reason ? '#111827' : '#E5E7EB',
                backgroundColor: cancelReason === reason ? '#F9FAFB' : '#fff',
              }}
            >
              {/* Radio dot */}
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: cancelReason === reason ? '#111827' : '#D1D5DB',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {cancelReason === reason && (
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#111827' }} />
                )}
              </View>
              <Text style={{ flex: 1, fontSize: 14, color: cancelReason === reason ? '#111827' : '#374151', fontWeight: cancelReason === reason ? '600' : '400' }}>
                {reason}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Custom reason input when "Other" is selected */}
          {cancelReason === 'Other' && (
            <View style={{ marginTop: 4 }}>
              <TextInput
                value={customCancelReason}
                onChangeText={setCustomCancelReason}
                placeholder="Please describe your reason..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                style={{
                  borderWidth: 1.5,
                  borderColor: customCancelReason.trim().length >= 3 ? '#111827' : '#E5E7EB',
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 14,
                  color: '#111827',
                  textAlignVertical: 'top',
                  minHeight: 90,
                  backgroundColor: '#F9FAFB',
                }}
              />
              {customCancelReason.trim().length > 0 && customCancelReason.trim().length < 3 && (
                <Text style={{ color: '#EF4444', fontSize: 12, marginTop: 4, marginLeft: 4 }}>
                  Please enter at least 3 characters
                </Text>
              )}
            </View>
          )}

          {/* Confirm button */}
          <TouchableOpacity
            onPress={() => cancelMutation.mutate()}
            disabled={!cancelReasonValid || cancelMutation.isPending}
            style={{
              backgroundColor: cancelReasonValid ? '#EF4444' : '#E5E7EB',
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
              marginTop: 8,
            }}
          >
            {cancelMutation.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ color: cancelReasonValid ? '#fff' : '#9CA3AF', fontWeight: '700', fontSize: 15 }}>Confirm Cancellation</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </BottomSheet>

      {/* Return Reason Bottom Sheet */}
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
