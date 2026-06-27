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
};
