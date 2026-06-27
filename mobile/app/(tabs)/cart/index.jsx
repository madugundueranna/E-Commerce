import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import CartItemRow from '../../../components/CartItemRow';
import EmptyState from '../../../components/EmptyState';
import { formatPrice } from '../../../components/PriceText';
import { getCart, updateCartItem, removeCartItem, applyCoupon, removeCoupon } from '../../../lib/api/cartApi';
import useCartStore from '../../../store/cartStore';
import { showToast } from '../../../components/Toast';

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const [coupon, setCoupon] = useState('');

  const { data, isLoading } = useQuery({ queryKey: ['cart'], queryFn: getCart });
  const cart = data?.cart || data;
  const items = cart?.items || [];

  useEffect(() => { setItemCount(items.length); }, [items.length]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ['cart'] });

  const updateMutation = useMutation({
    mutationFn: ({ productId, quantity }) => updateCartItem(productId, { quantity }),
    onSuccess: () => invalidate(),
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const removeMutation = useMutation({
    mutationFn: (productId) => removeCartItem(productId),
    onSuccess: () => invalidate(),
  });

  const couponMutation = useMutation({
    mutationFn: () => applyCoupon({ code: coupon }),
    onSuccess: () => { showToast('Coupon applied!'); invalidate(); },
    onError: (err) => showToast(err.message || 'Invalid coupon', 'error'),
  });

  const removeCouponMutation = useMutation({
    mutationFn: removeCoupon,
    onSuccess: () => { showToast('Coupon removed'); setCoupon(''); invalidate(); },
  });

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;
  if (!items.length) return <EmptyState icon="bag-outline" title="Your cart is empty" message="Add items to your cart to continue" cta="Start Shopping" onCta={() => router.push('/(tabs)/home')} />;

  const subtotal = cart?.subtotal || items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = cart?.discount || 0;
  const tax = cart?.tax || 0;
  const total = cart?.total || subtotal - discount + tax;
  const appliedCoupon = cart?.coupon;

  return (
    <View className="flex-1 bg-gray-50">
      <View style={{ paddingTop: insets.top + 16 }} className="px-4 pb-4 bg-white border-b border-gray-100">
        <Text className="text-2xl font-bold text-gray-900">Cart ({items.length})</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 120 }}>
        <View className="bg-white rounded-2xl px-4">
          {items.map((item) => (
            <CartItemRow key={item._id} item={item} onUpdate={(q) => updateMutation.mutate({ productId: item.product?.productId || item.productId, quantity: q })} onRemove={() => removeMutation.mutate(item.product?.productId || item.productId)} />
          ))}
        </View>
        {/* Coupon */}
        <View className="bg-white rounded-2xl p-4">
          <Text className="font-semibold text-gray-900 mb-3">Coupon Code</Text>
          {appliedCoupon ? (
            <View className="flex-row items-center justify-between bg-gray-100 rounded-xl px-4 py-3">
              <Text className="font-semibold text-gray-900">{appliedCoupon.code}</Text>
              <TouchableOpacity onPress={() => removeCouponMutation.mutate()}><Text className="text-red-500 text-sm font-medium">Remove</Text></TouchableOpacity>
            </View>
          ) : (
            <View className="flex-row gap-2">
              <TextInput value={coupon} onChangeText={setCoupon} placeholder="Enter coupon code" className="flex-1 bg-gray-100 rounded-xl px-4 py-3 text-gray-900" autoCapitalize="characters" placeholderTextColor="#9CA3AF" />
              <TouchableOpacity onPress={() => couponMutation.mutate()} className="bg-black rounded-xl px-5 py-3"><Text className="text-white font-semibold">Apply</Text></TouchableOpacity>
            </View>
          )}
        </View>
        {/* Summary */}
        <View className="bg-white rounded-2xl p-4 gap-2">
          <Text className="font-semibold text-gray-900 mb-1">Order Summary</Text>
          <View className="flex-row justify-between"><Text className="text-gray-500">Subtotal</Text><Text className="text-gray-900">{formatPrice(subtotal)}</Text></View>
          {discount > 0 && <View className="flex-row justify-between"><Text className="text-green-500">Discount</Text><Text className="text-green-500">-{formatPrice(discount)}</Text></View>}
          <View className="flex-row justify-between"><Text className="text-gray-500">GST (18%)</Text><Text className="text-gray-900">{formatPrice(tax)}</Text></View>
          <View className="h-px bg-gray-100 my-1" />
          <View className="flex-row justify-between"><Text className="font-bold text-gray-900">Total</Text><Text className="font-bold text-gray-900 text-lg">{formatPrice(total)}</Text></View>
        </View>
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom + 16 }} className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-white border-t border-gray-100">
        <TouchableOpacity onPress={() => router.push('/checkout')} className="bg-black rounded-xl py-4 items-center">
          <Text className="text-white font-bold text-base">Proceed to Checkout · {formatPrice(total)}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
