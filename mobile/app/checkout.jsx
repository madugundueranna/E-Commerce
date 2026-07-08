import { useState, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../components/Header';
import AddressCard from '../components/AddressCard';
import { formatPrice } from '../components/PriceText';
import { getAddresses } from '../lib/api/addressApi';
import { getCart } from '../lib/api/cartApi';
import { placeOrder, buyNowOrder } from '../lib/api/orderApi';
import { initiateRazorpayOrder } from '../lib/api/paymentApi';
import RazorpayWebCheckout from '../components/RazorpayWebCheckout';
import useAuthStore from '../store/authStore';
import { showToast } from '../components/Toast';

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const params = useLocalSearchParams();
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [placing, setPlacing] = useState(false);

  // ── Razorpay WebView modal state ────────────────────────────────────────
  const [rzpModal, setRzpModal] = useState(null); // { razorpayOrderId, keyId, amount }
  const rzpSettleRef = useRef(null); // { resolve, reject }

  // Opens the WebView payment sheet and returns a Promise that resolves with
  // { razorpay_payment_id, razorpay_order_id, razorpay_signature } on success.
  const openRazorpaySheet = (data) =>
    new Promise((resolve, reject) => {
      rzpSettleRef.current = { resolve, reject };
      setRzpModal(data);
    });

  const handleRzpSuccess = (data) => {
    setRzpModal(null);
    rzpSettleRef.current?.resolve(data);
  };
  const handleRzpCancel = () => {
    setRzpModal(null);
    rzpSettleRef.current?.reject({ code: 0, reason: 'payment_cancelled' });
  };
  const handleRzpFailure = (error) => {
    setRzpModal(null);
    rzpSettleRef.current?.reject({ description: error?.description || 'Payment failed' });
  };

  // ── Buy Now mode ────────────────────────────────────────────────────────
  const isBuyNow = params.buyNow === '1';
  const buyNowItem = useMemo(() => {
    if (!isBuyNow) return null;
    const price = parseFloat(params.price) || 0;
    const qty = parseInt(params.quantity, 10) || 1;
    const subtotal = price * qty;
    const tax = Math.round(subtotal * 0.18);
    return {
      productId: params.productId,
      name: params.name,
      image: params.image,
      price,
      quantity: qty,
      variant: params.variant ? (() => { try { return JSON.parse(params.variant); } catch { return null; } })() : null,
      subtotal,
      tax,
      total: subtotal + tax,
      stock: parseInt(params.stock, 10) || 99,
    };
  }, [isBuyNow, params]);

  // ── Data queries ────────────────────────────────────────────────────────
  const { data: addrData, isLoading: addrLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
  });
  const addresses = addrData?.addresses || addrData || [];

  const { data: cartData, isLoading: cartLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: !isBuyNow,
  });
  const cart = isBuyNow ? null : (cartData?.cart || cartData);

  // ── Derived values ──────────────────────────────────────────────────────
  const subtotal = isBuyNow ? buyNowItem.subtotal : (cart?.subtotal || 0);
  const discount  = isBuyNow ? 0                  : (cart?.discount  || 0);
  const tax       = isBuyNow ? buyNowItem.tax      : (cart?.tax       || 0);
  const total     = isBuyNow ? buyNowItem.total    : (cart?.total     || 0);

  const addr = selectedAddress
    ? addresses.find((a) => a.addressId === selectedAddress)
    : addresses.find((a) => a.isDefault) || addresses[0];

  const isReady   = !addrLoading && (isBuyNow || !cartLoading) && !placing;
  const hasItems  = isBuyNow ? true : (cart?.items?.length ?? 0) > 0;
  const canOrder  = isReady && !!addr && hasItems;

  // ── Place order handler ─────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (!addr) {
      Alert.alert('No Address', 'Please add or select a delivery address before placing your order.', [
        { text: 'Add Address', onPress: () => router.push('/profile/add-address') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    if (!addr.addressId) {
      Alert.alert('Address Error', 'This address is invalid. Please go to Addresses and re-select one.');
      return;
    }
    if (!isBuyNow && !cart?.items?.length) {
      showToast('Your cart is empty', 'error');
      return;
    }

    setPlacing(true);
    try {
      let orderId;

      if (paymentMethod === 'razorpay') {
        // ── Step 1: Create Razorpay order on server (no DB order yet) ────
        // For Buy Now, pass the local total so the server can create the correct Razorpay order.
        // For cart checkout, the server reads the cart total itself (tamper-proof).
        let paymentInit;
        try {
          paymentInit = await initiateRazorpayOrder(isBuyNow ? { amount: total } : undefined);
        } catch (err) {
          const msg = err?.message || 'Failed to initialize payment. Please try again.';
          showToast(msg, 'error');
          return;
        }

        // ── Step 2: Open Razorpay WebView payment sheet ───────────────
        let payResult;
        try {
          payResult = await openRazorpaySheet({
            razorpayOrderId: paymentInit.razorpayOrderId,
            keyId: paymentInit.keyId,
            amount: paymentInit.amount,
            userEmail: user?.email,
            userName: user?.name,
            userPhone: user?.phone,
          });
        } catch (payErr) {
          const isCancelled =
            payErr?.code === 0 ||
            payErr?.description?.toLowerCase?.().includes('cancel') ||
            payErr?.reason === 'payment_cancelled';
          showToast(
            isCancelled ? 'Payment cancelled.' : (payErr?.description || payErr?.message || 'Payment failed. Please try again.'),
            'error'
          );
          return; // no DB order was created — nothing to roll back
        }

        // ── Step 3: Place order with payment proof (server verifies sig) ─
        const payload = isBuyNow
          ? {
              productId: buyNowItem.productId,
              quantity: buyNowItem.quantity,
              variant: buyNowItem.variant || undefined,
              addressId: addr.addressId,
              paymentMethod: 'razorpay',
              razorpayPaymentId: payResult.razorpay_payment_id,
              razorpaySignature: payResult.razorpay_signature,
              razorpayOrderId: payResult.razorpay_order_id,
            }
          : {
              addressId: addr.addressId,
              paymentMethod: 'razorpay',
              razorpayPaymentId: payResult.razorpay_payment_id,
              razorpaySignature: payResult.razorpay_signature,
              razorpayOrderId: payResult.razorpay_order_id,
            };

        const orderData = await (isBuyNow ? buyNowOrder(payload) : placeOrder(payload));
        if (!orderData?.orderId) throw new Error('Order was not created properly. Please contact support.');
        orderId = orderData.orderId;

      } else {
        // ── COD: place order directly ───────────────────────────────────
        const payload = isBuyNow
          ? {
              productId: buyNowItem.productId,
              quantity: buyNowItem.quantity,
              variant: buyNowItem.variant || undefined,
              addressId: addr.addressId,
              paymentMethod: 'cod',
            }
          : { addressId: addr.addressId, paymentMethod: 'cod' };

        const orderData = await (isBuyNow ? buyNowOrder(payload) : placeOrder(payload));
        if (!orderData?.orderId) throw new Error('Order was not created properly. Please try again.');
        orderId = orderData.orderId;
      }

      if (!isBuyNow) qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      router.replace({ pathname: '/order-success', params: { orderId } });

    } catch (err) {
      const message = err?.message || 'Could not place order. Please try again.';
      if (err?.status === 400 && message.toLowerCase().includes('payment')) {
        showToast(message, 'error');
      } else if (err?.status === 400 && message.toLowerCase().includes('stock')) {
        showToast(message, 'error');
      } else if (err?.status === 400 && message.toLowerCase().includes('cart')) {
        showToast('Your cart is empty or has changed. Please review it.', 'error');
        router.push('/(tabs)/cart');
      } else if (err?.status === 404) {
        showToast('Address not found. Please reselect your address.', 'error');
      } else if (err?.status === 401 || err?.status === 403) {
        showToast('Session expired. Please log in again.', 'error');
      } else {
        showToast(message, 'error');
      }
    } finally {
      setPlacing(false);
    }
  };

  const PAYMENT_OPTIONS = [
    { key: 'cod', label: 'Cash on Delivery', sub: 'Pay when you receive' },
    { key: 'razorpay', label: 'Pay Online', sub: 'Cards, UPI, Net Banking' },
  ];

  return (
    <View className="flex-1 bg-gray-50">
      <Header title={isBuyNow ? 'Buy Now' : 'Checkout'} />

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Buy Now product preview ─────────────────────────────────── */}
        {isBuyNow && buyNowItem && (
          <View className="bg-white rounded-2xl p-4">
            <Text className="font-bold text-gray-900 mb-3">Item</Text>
            <View className="flex-row gap-3 items-center">
              {buyNowItem.image ? (
                <Image
                  source={{ uri: buyNowItem.image }}
                  style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: '#F3F4F6' }}
                  contentFit="cover"
                />
              ) : (
                <View style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: '#F3F4F6' }} />
              )}
              <View className="flex-1 gap-0.5">
                <Text className="font-semibold text-gray-900 text-sm" numberOfLines={2}>
                  {buyNowItem.name}
                </Text>
                {buyNowItem.variant && (
                  <Text className="text-gray-400 text-xs">
                    {Object.entries(buyNowItem.variant).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                  </Text>
                )}
                <Text className="text-gray-500 text-xs mt-0.5">Qty: {buyNowItem.quantity}</Text>
                <Text className="font-bold text-gray-900 text-sm mt-0.5">
                  {formatPrice(buyNowItem.price * buyNowItem.quantity)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ── Delivery Address ────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="font-bold text-gray-900">Delivery Address</Text>
            <TouchableOpacity
              onPress={() => router.push('/profile/addresses')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text className="text-gray-500 text-sm font-medium">Change</Text>
            </TouchableOpacity>
          </View>

          {addrLoading ? (
            <ActivityIndicator size="small" color="#000" style={{ paddingVertical: 16 }} />
          ) : addr ? (
            <AddressCard address={addr} selected onSelect={() => {}} />
          ) : (
            <TouchableOpacity
              onPress={() => router.push('/profile/add-address')}
              className="border border-dashed border-gray-300 rounded-xl py-5 items-center gap-1"
              activeOpacity={0.7}
            >
              <Text className="text-gray-700 font-semibold text-sm">+ Add Delivery Address</Text>
              <Text className="text-gray-400 text-xs">Required to place your order</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Payment Method ──────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4 gap-3">
          <Text className="font-bold text-gray-900">Payment Method</Text>
          {PAYMENT_OPTIONS.map((m) => (
            <TouchableOpacity
              key={m.key}
              onPress={() => setPaymentMethod(m.key)}
              activeOpacity={0.8}
              className={`flex-row items-center gap-3 p-3 rounded-xl border ${
                paymentMethod === m.key ? 'border-black bg-gray-50' : 'border-gray-200 bg-white'
              }`}
            >
              <View
                className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                  paymentMethod === m.key ? 'border-black' : 'border-gray-300'
                }`}
              >
                {paymentMethod === m.key && <View className="w-2.5 h-2.5 rounded-full bg-black" />}
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-gray-900 text-sm">{m.label}</Text>
                <Text className="text-gray-400 text-xs mt-0.5">{m.sub}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Order Summary ───────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4 gap-2">
          <Text className="font-bold text-gray-900 mb-1">Order Summary</Text>
          <View className="flex-row justify-between">
            <Text className="text-gray-500">Subtotal</Text>
            <Text className="text-gray-900">{formatPrice(subtotal)}</Text>
          </View>
          {discount > 0 && (
            <View className="flex-row justify-between">
              <Text className="text-green-500">Discount</Text>
              <Text className="text-green-500">-{formatPrice(discount)}</Text>
            </View>
          )}
          <View className="flex-row justify-between">
            <Text className="text-gray-500">GST (18%)</Text>
            <Text className="text-gray-900">{formatPrice(tax)}</Text>
          </View>
          <View className="h-px bg-gray-100 my-1" />
          <View className="flex-row justify-between">
            <Text className="font-bold text-gray-900">Total</Text>
            <Text className="font-bold text-gray-900 text-lg">{formatPrice(total)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* ── Place Order Button ──────────────────────────────────────────── */}
      <View
        style={{ paddingBottom: insets.bottom + 16 }}
        className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-white border-t border-gray-100"
      >
        <TouchableOpacity
          onPress={handlePlaceOrder}
          disabled={!canOrder}
          activeOpacity={0.85}
          className={`rounded-xl py-4 items-center ${canOrder ? 'bg-black' : 'bg-gray-300'}`}
        >
          {placing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className={`font-bold text-base ${canOrder ? 'text-white' : 'text-gray-500'}`}>
              {!addr ? 'Add Address to Continue' : `Place Order · ${formatPrice(total)}`}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Razorpay WebView payment modal ──────────────────────────────── */}
      <RazorpayWebCheckout
        visible={!!rzpModal}
        razorpayOrderId={rzpModal?.razorpayOrderId}
        keyId={rzpModal?.keyId}
        amount={rzpModal?.amount}
        userName={rzpModal?.userName}
        userEmail={rzpModal?.userEmail}
        userPhone={rzpModal?.userPhone}
        onSuccess={handleRzpSuccess}
        onCancel={handleRzpCancel}
        onFailure={handleRzpFailure}
      />
    </View>
  );
}
