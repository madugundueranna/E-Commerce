export const CANCEL_REASONS = [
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

export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
};

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELED: 'canceled',
  RETURNED: 'returned',
  REFUNDED: 'refunded',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const PAYMENT_METHOD = {
  RAZORPAY: 'razorpay',
  COD: 'cod',
  WALLET: 'wallet',
};

export const PRODUCT_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
};

export const NOTIFICATION_TYPE = {
  ORDER: 'order',
  PROMO: 'promo',
  SYSTEM: 'system',
  REVIEW: 'review',
  PAYMENT: 'payment',
  ACCOUNT: 'account',
  WISHLIST: 'wishlist',
  CART: 'cart',
  OFFER: 'offer',
};

export const NOTIFICATION_REF_TYPE = {
  ORDER: 'order',
  PRODUCT: 'product',
  PAYMENT: 'payment',
  REVIEW: 'review',
  CART: 'cart',
  WISHLIST: 'wishlist',
  ACCOUNT: 'account',
  SUPPORT: 'support',
};

export const NOTIFICATION_PRIORITY = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent',
};

export const ID_PREFIXES = {
  USER: 'USR',
  PRODUCT: 'PRD',
  CATEGORY: 'CAT',
  ORDER: 'ORD',
  PAYMENT: 'PAY',
  REVIEW: 'REV',
  COUPON: 'CPN',
  ADDRESS: 'ADR',
  NOTIFICATION: 'NTF',
  CART: 'CART',
  WISHLIST: 'WISH',
};

export const CACHE_KEYS = {
  PRODUCT_LIST: (hash) => `products:list:${hash}`,
  PRODUCT_SLUG: (slug) => `product:${slug}`,
  PRODUCTS_FEATURED: 'products:featured',
  CATEGORIES_TREE: 'categories:tree',
  CART: (userId) => `cart:${userId}`,
  USER: (userId) => `user:${userId}`,
  ADMIN_STATS: 'admin:stats',
};

export const CACHE_TTL = {
  PRODUCT_LIST: 60,
  PRODUCT_SLUG: 300,
  PRODUCTS_FEATURED: 300,
  CATEGORIES_TREE: 600,
  CART: 300,
  USER: 300,
  ADMIN_STATS: 30,
};

export const QUEUE_NAMES = {
  EMAIL: 'email',
  NOTIFICATION: 'notification',
};

export const EMAIL_JOB_TYPES = {
  OTP: 'otp',
  ORDER_CONFIRMED: 'order-confirmed',
  ORDER_SHIPPED: 'order-shipped',
  ORDER_DELIVERED: 'order-delivered',
  ABANDONED_CART: 'abandoned-cart',
};

export const NOTIFICATION_JOB_TYPES = {
  ORDER_STATUS: 'order-status',
  LOW_STOCK: 'low-stock',
  PROMO: 'promo',
  PAYMENT_SUCCESS: 'payment-success',
  PAYMENT_FAILED: 'payment-failed',
  REFUND: 'refund',
  ACCOUNT: 'account',
  REVIEW: 'review',
  WISHLIST_PRICE_DROP: 'wishlist-price-drop',
  BACK_IN_STOCK: 'back-in-stock',
};
