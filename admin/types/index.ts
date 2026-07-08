// Shared entity types mirroring the backend API contract.

export type Role = 'user' | 'admin';

export interface User {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  isActive: boolean;
  isVerified: boolean;
  avatar?: string;
  defaultAddress?: Address;
  createdAt?: string;
}

export interface Address {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  isActive: boolean;
  isVerified: boolean;
  avatar?: string;
  defaultAddress?: Address;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'canceled'
  | 'returned'
  | 'refunded';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'canceled',
  'returned',
  'refunded',
];

export interface OrderItem {
  product: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  variant?: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface OrderPayment {
  paymentId?: string;
  method?: string;
  status?: string;
  amount?: number;
}

export interface Order {
  orderId: string;
  user: { userId: string; name: string; email: string; phone?: string };
  items: OrderItem[];
  shippingAddress: Address;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  subtotal: number;
  discount: number;
  tax: number;
  shippingCharge: number;
  total: number;
  coupon?: { code: string; discount: number };
  payment?: OrderPayment;
  trackingNumber?: string;
  estimatedDelivery?: string;
  cancelReason?: string;
  returnReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  url: string;
  publicId: string;
}

export interface ProductDiscount {
  type: 'percentage' | 'flat';
  value: number;
}

export interface ProductVariant {
  name: string;
  options: string[];
}

export interface ProductSpecification {
  key: string;
  value: string;
}

export type ProductStatus = 'draft' | 'published';

export interface Product {
  productId: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category: string | { categoryId: string; name: string };
  brand?: string;
  price: number;
  compareAtPrice?: number;
  discount?: ProductDiscount;
  images: ProductImage[];
  thumbnail?: string;
  stock: number;
  lowStockThreshold?: number;
  sku?: string;
  variants?: ProductVariant[];
  specifications?: ProductSpecification[];
  tags?: string[];
  avgRating?: number;
  ratingCount?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  status: ProductStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent: string | null;
  isActive: boolean;
  children?: Category[];
}

export interface Coupon {
  couponId: string;
  code: string;
  type: 'percentage' | 'flat';
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  perUserLimit: number;
  validFrom?: string;
  validUntil: string;
  isActive: boolean;
  applicableCategories?: string[];
}

export interface Review {
  reviewId: string;
  user: { userId: string; name: string };
  product: { productId: string; name: string };
  order?: string;
  rating: number;
  title?: string;
  comment: string;
  images?: ProductImage[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  helpfulCount?: number;
  createdAt?: string;
}

export interface AdminStats {
  totalUsers: number;
  ordersByStatus: Record<string, number>;
  revenue: { today: number; week: number; month: number; total: number };
  topProducts: { _id: string; name: string; totalSold: number }[];
  lowStockAlerts: {
    productId: string;
    name: string;
    stock: number;
    lowStockThreshold: number;
  }[];
}

export interface ApiErrorShape {
  status: number;
  message: string;
  errors?: { field?: string; message: string }[] | string[];
}
