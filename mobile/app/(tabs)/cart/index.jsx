import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import CartItemRow from '../../../components/CartItemRow';
import { formatPrice } from '../../../components/PriceText';
import { getCart, updateCartItem, removeCartItem, applyCoupon, removeCoupon } from '../../../lib/api/cartApi';
import useCartStore from '../../../store/cartStore';
import { showToast } from '../../../components/Toast';

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const [coupon, setCoupon] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['cart'], queryFn: getCart });
  const cart = data?.cart || data;
  const items = (cart?.items || []).filter((i) => i.productId);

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
    onError: (err) => showToast(err.message || 'Could not remove item', 'error'),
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

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}>
        <MaterialIcons name="wifi-off" size={48} color="#D1D5DB" />
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 16, textAlign: 'center' }}>Could not load cart</Text>
        <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 16, backgroundColor: '#111827', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#111827' }}>My Cart</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
            <MaterialIcons name="shopping-cart" size={44} color="#D1D5DB" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', textAlign: 'center' }}>Your cart is empty</Text>
          <Text style={{ fontSize: 14, color: '#9CA3AF', textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
            Looks like you haven't added anything yet. Start shopping!
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/home')}
            style={{ marginTop: 28, backgroundColor: '#000', borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14 }}
            activeOpacity={0.85}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Start Shopping</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const subtotal = cart?.subtotal || items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = cart?.discount || 0;
  const tax = cart?.tax || 0;
  const total = cart?.total || subtotal - discount + tax;
  const appliedCoupon = cart?.coupon;
  const savings = discount > 0 ? discount : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      {/* ── Header ── */}
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#111827' }}>My Cart</Text>
          <Text style={{ fontSize: 12, color: '#9CA3AF', marginTop: 2 }}>{items.length} item{items.length !== 1 ? 's' : ''}</Text>
        </View>
        <View style={{ backgroundColor: '#111827', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 }}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{items.length}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 140 }}
      >
        {/* ── Cart Items ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, overflow: 'hidden' }}>
          {items.map((item, i) => (
            <CartItemRow
              key={item.productId || String(i)}
              item={item}
              onUpdate={(q) => updateMutation.mutate({ productId: item.productId, quantity: q })}
              onRemove={() => removeMutation.mutate(item.productId)}
            />
          ))}
        </View>

        {/* ── Savings banner ── */}
        {savings > 0 && (
          <View style={{ backgroundColor: '#ECFDF5', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <MaterialIcons name="local-offer" size={18} color="#059669" />
            <Text style={{ color: '#065F46', fontWeight: '600', fontSize: 13 }}>
              You save {formatPrice(savings)} on this order!
            </Text>
          </View>
        )}

        {/* ── Coupon ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <MaterialIcons name="confirmation-number" size={18} color="#374151" />
            <Text style={{ fontWeight: '700', color: '#111827', fontSize: 14 }}>Coupon Code</Text>
          </View>
          {appliedCoupon ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ECFDF5', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: '#A7F3D0' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MaterialIcons name="check-circle" size={16} color="#059669" />
                <Text style={{ fontWeight: '700', color: '#065F46', fontSize: 14 }}>{appliedCoupon.code}</Text>
              </View>
              <TouchableOpacity onPress={() => removeCouponMutation.mutate()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '600' }}>Remove</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={coupon}
                onChangeText={setCoupon}
                placeholder="Enter coupon code"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                style={{ flex: 1, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111827', fontWeight: '600', letterSpacing: 1 }}
              />
              <TouchableOpacity
                onPress={() => couponMutation.mutate()}
                disabled={couponMutation.isPending || !coupon.trim()}
                style={{ backgroundColor: coupon.trim() ? '#111827' : '#E5E7EB', borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' }}
                activeOpacity={0.85}
              >
                {couponMutation.isPending
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={{ color: coupon.trim() ? '#fff' : '#9CA3AF', fontWeight: '700', fontSize: 13 }}>Apply</Text>
                }
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Order Summary ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, gap: 0 }}>
          <Text style={{ fontWeight: '800', color: '#111827', fontSize: 15, marginBottom: 14 }}>Order Summary</Text>

          <SummaryRow label="Subtotal" value={formatPrice(subtotal)} />
          {discount > 0 && (
            <SummaryRow label="Coupon Discount" value={`-${formatPrice(discount)}`} valueColor="#059669" />
          )}
          <SummaryRow label="GST (18%)" value={formatPrice(tax)} />

          <View style={{ height: 1, backgroundColor: '#F3F4F6', marginVertical: 12 }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#111827' }}>Total</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#111827' }}>{formatPrice(total)}</Text>
          </View>

          {savings > 0 && (
            <View style={{ marginTop: 10, backgroundColor: '#ECFDF5', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MaterialIcons name="savings" size={14} color="#059669" />
              <Text style={{ color: '#059669', fontSize: 12, fontWeight: '600' }}>
                Total savings: {formatPrice(savings)}
              </Text>
            </View>
          )}
        </View>

        {/* ── Delivery info ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="local-shipping" size={20} color="#6366F1" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: '#111827', fontSize: 13 }}>Free Delivery</Text>
            <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 1 }}>Estimated 5–7 business days</Text>
          </View>
          <MaterialIcons name="check-circle" size={18} color="#059669" />
        </View>
      </ScrollView>

      {/* ── Checkout Footer ── */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
        <TouchableOpacity
          onPress={() => router.push('/checkout')}
          style={{ backgroundColor: '#111827', borderRadius: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}
          activeOpacity={0.85}
        >
          <MaterialIcons name="lock" size={16} color="#fff" />
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>
            Checkout · {formatPrice(total)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function SummaryRow({ label, value, valueColor = '#374151' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 5 }}>
      <Text style={{ color: '#6B7280', fontSize: 14 }}>{label}</Text>
      <Text style={{ color: valueColor, fontSize: 14, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}
