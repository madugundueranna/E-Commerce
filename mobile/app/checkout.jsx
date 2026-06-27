import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../components/Header';
import AddressCard from '../components/AddressCard';
import { formatPrice } from '../components/PriceText';
import { getAddresses } from '../lib/api/addressApi';
import { getCart } from '../lib/api/cartApi';
import { placeOrder } from '../lib/api/orderApi';
import { verifyPayment } from '../lib/api/paymentApi';
import { openRazorpay } from '../lib/razorpay';
import useAuthStore from '../store/authStore';
import { showToast } from '../components/Toast';

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [loading, setLoading] = useState(false);

  const { data: addrData } = useQuery({ queryKey: ['addresses'], queryFn: getAddresses });
  const addresses = addrData?.addresses || addrData || [];
  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart });
  const cart = cartData?.cart || cartData;
  const total = cart?.total || 0;

  const addr = selectedAddress ? addresses.find((a) => a.addressId === selectedAddress) : addresses.find((a) => a.isDefault) || addresses[0];

  const orderMutation = useMutation({ mutationFn: placeOrder });

  const handlePlaceOrder = async () => {
    if (!addr) return Alert.alert('Error', 'Please select a delivery address');
    setLoading(true);
    try {
      const orderData = await orderMutation.mutateAsync({ addressId: addr.addressId, paymentMethod });
      if (paymentMethod === 'razorpay') {
        const payResult = await openRazorpay({ razorpayOrderId: orderData.razorpayOrderId, keyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID, amount: total, userEmail: user?.email, userName: user?.name, userPhone: user?.phone });
        await verifyPayment({ razorpayPaymentId: payResult.razorpay_payment_id, razorpaySignature: payResult.razorpay_signature, razorpayOrderId: payResult.razorpay_order_id });
      }
      router.replace({ pathname: '/order-success', params: { orderId: orderData.orderId } });
    } catch (err) {
      showToast(err.message || 'Order failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="Checkout" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 120 }}>
        {/* Address */}
        <View className="bg-white rounded-2xl p-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="font-bold text-gray-900">Delivery Address</Text>
            <TouchableOpacity onPress={() => router.push('/profile/addresses')}><Text className="text-gray-500 text-sm">Change</Text></TouchableOpacity>
          </View>
          {addr ? (
            <AddressCard address={addr} selected={true} />
          ) : (
            <TouchableOpacity onPress={() => router.push('/profile/add-address')} className="border border-dashed border-gray-300 rounded-xl py-4 items-center">
              <Text className="text-gray-500 text-sm">+ Add Delivery Address</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Payment */}
        <View className="bg-white rounded-2xl p-4 gap-3">
          <Text className="font-bold text-gray-900">Payment Method</Text>
          {[{ key: 'razorpay', label: 'Pay Online', sub: 'Cards, UPI, Net Banking' }, { key: 'cod', label: 'Cash on Delivery', sub: 'Pay when you receive' }].map((m) => (
            <TouchableOpacity key={m.key} onPress={() => setPaymentMethod(m.key)} className={`flex-row items-center gap-3 p-3 rounded-xl border ${paymentMethod === m.key ? 'border-black bg-gray-50' : 'border-gray-200 bg-white'}`}>
              <View className={`w-5 h-5 rounded-full border-2 items-center justify-center ${paymentMethod === m.key ? 'border-black' : 'border-gray-300'}`}>
                {paymentMethod === m.key && <View className="w-2.5 h-2.5 rounded-full bg-black" />}
              </View>
              <View><Text className="font-semibold text-gray-900 text-sm">{m.label}</Text><Text className="text-gray-400 text-xs">{m.sub}</Text></View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary */}
        {cart && (
          <View className="bg-white rounded-2xl p-4 gap-2">
            <Text className="font-bold text-gray-900 mb-1">Order Summary</Text>
            <View className="flex-row justify-between"><Text className="text-gray-500">Subtotal</Text><Text className="text-gray-900">{formatPrice(cart.subtotal)}</Text></View>
            {cart.discount > 0 && <View className="flex-row justify-between"><Text className="text-green-500">Discount</Text><Text className="text-green-500">-{formatPrice(cart.discount)}</Text></View>}
            <View className="flex-row justify-between"><Text className="text-gray-500">GST (18%)</Text><Text className="text-gray-900">{formatPrice(cart.tax)}</Text></View>
            <View className="h-px bg-gray-100 my-1" />
            <View className="flex-row justify-between"><Text className="font-bold text-gray-900">Total</Text><Text className="font-bold text-gray-900 text-lg">{formatPrice(total)}</Text></View>
          </View>
        )}
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom + 16 }} className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-white border-t border-gray-100">
        <TouchableOpacity onPress={handlePlaceOrder} disabled={loading} className={`bg-black rounded-xl py-4 items-center ${loading ? 'opacity-60' : ''}`}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold text-base">Place Order · {formatPrice(total)}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
