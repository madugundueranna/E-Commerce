import { ID_PREFIXES } from '../common/Constants.js';

const generateRandomString = (prefix, length = 6) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = prefix + '-';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

// Zero-padded numeric IDs: CART000001 – CART999999
const generateNumericId = (prefix, digits = 6) => {
  const num = Math.floor(Math.random() * (Math.pow(10, digits) - 1)) + 1;
  return `${prefix}${String(num).padStart(digits, '0')}`;
};

export const generateUserId = () => generateRandomString(ID_PREFIXES.USER);
export const generateProductId = () => generateRandomString(ID_PREFIXES.PRODUCT);
export const generateCategoryId = () => generateRandomString(ID_PREFIXES.CATEGORY);
export const generateOrderId = () => generateRandomString(ID_PREFIXES.ORDER);
export const generatePaymentId = () => generateRandomString(ID_PREFIXES.PAYMENT);
export const generateReviewId = () => generateRandomString(ID_PREFIXES.REVIEW);
export const generateCouponId = () => generateRandomString(ID_PREFIXES.COUPON);
export const generateAddressId = () => generateRandomString(ID_PREFIXES.ADDRESS);
export const generateNotificationId = () => generateRandomString(ID_PREFIXES.NOTIFICATION);
export const generateCartId = () => generateNumericId(ID_PREFIXES.CART);
export const generateWishlistId = () => generateNumericId(ID_PREFIXES.WISHLIST);
