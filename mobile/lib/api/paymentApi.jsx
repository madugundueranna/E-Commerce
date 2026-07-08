import api from '../api';

// Creates a Razorpay order on the server.
// Cart checkout: call with no args — server reads cart amount.
// Buy Now: pass { amount } — server uses it to create the Razorpay order.
export const initiateRazorpayOrder = (data) =>
  api.post('/payments/razorpay/initiate', data).then((r) => r.data);

// Legacy verify endpoint kept for webhook fallback compatibility
export const verifyPayment = (body) => api.post('/payments/verify', body).then((r) => r.data);
