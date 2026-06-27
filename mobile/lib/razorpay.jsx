import RazorpayCheckout from 'react-native-razorpay';

export async function openRazorpay({ razorpayOrderId, keyId, amount, userEmail, userName, userPhone }) {
  const options = {
    description: 'ShopApp Order',
    currency: 'INR',
    key: keyId || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID,
    amount: String(amount),
    order_id: razorpayOrderId,
    name: 'ShopApp',
    prefill: { email: userEmail || '', contact: userPhone || '', name: userName || '' },
    theme: { color: '#000000' },
  };
  return RazorpayCheckout.open(options);
}
