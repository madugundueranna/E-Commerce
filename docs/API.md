# ShopApp E-Commerce API Reference

**Base URL:** `http://localhost:5000/api`
**Interactive Docs (Swagger UI):** `http://localhost:5000/api-docs`
**OpenAPI JSON:** `http://localhost:5000/api-docs.json`

---

## Global Conventions

### Authentication
Protected endpoints require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <accessToken>
```
Tokens are obtained from `POST /auth/login`. Access tokens expire in **15 min**.
Use `POST /auth/refresh` to rotate both tokens.

### Currency
All monetary values are in **paise** (1 INR = 100 paise).
`price: 149900` = ₹1,499.00

### Response Envelope
```json
{ "success": true, "message": "...", "data": { ... } }
```

### Validation Errors (422)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Valid email is required" }]
}
```

### Prefixed IDs
| Prefix | Resource     |
|--------|--------------|
| USR-   | User         |
| PRD-   | Product      |
| CAT-   | Category     |
| ORD-   | Order        |
| PAY-   | Payment      |
| REV-   | Review       |
| CPN-   | Coupon       |
| ADR-   | Address      |
| NTF-   | Notification |

---

## Auth `/api/auth`
> Rate-limited: 20 requests per 15 minutes per IP

| Method | Path              | Auth | Description |
|--------|-------------------|------|-------------|
| POST   | `/register`       | —    | Create account, send OTP |
| POST   | `/verify-otp`     | —    | Verify email with 6-digit OTP |
| POST   | `/resend-otp`     | —    | Resend OTP (always 200, 60s cooldown → 429) |
| POST   | `/login`          | —    | Returns `accessToken` + `refreshToken` |
| POST   | `/refresh`        | —    | Rotate token pair |
| POST   | `/logout`         | —    | Revoke refresh token |
| POST   | `/forgot-password`| —    | Send reset OTP (always 200) |
| POST   | `/reset-password` | —    | Reset password, revoke all sessions |

### POST /auth/register
Password must be **min 8 chars**, with at least one uppercase, one lowercase, and one digit (`^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$`).

```json
// Request
{ "name": "John Doe", "email": "john@example.com", "password": "SecurePass1" }

// 201 Response
{ "success": true, "data": { "userId": "USR-A1B2C3" } }
```

### POST /auth/login
```json
// Request
{ "email": "john@example.com", "password": "SecurePass1" }

// 200 Response
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": { "userId": "USR-A1B2C3", "name": "John Doe", "role": "user" }
  }
}
```

---

## Users `/api/users`
> All routes require authentication

| Method | Path                   | Description |
|--------|------------------------|-------------|
| GET    | `/me`                  | Get profile + default address (cached 5 min) |
| PATCH  | `/me`                  | Update name, phone |
| POST   | `/me/avatar`           | Upload avatar (multipart) |
| PATCH  | `/me/change-password`  | Change password, revoke all sessions |

---

## Products `/api/products`
> Public endpoints (no auth required)

| Method | Path                          | Description |
|--------|-------------------------------|-------------|
| GET    | `/`                           | Paginated listing with filters/sort (cached 60s) |
| GET    | `/search?q=`                  | Full-text search |
| GET    | `/featured`                   | Featured products (cached 5 min) |
| GET    | `/slug/:slug`                 | Product by URL slug (cached 5 min) |
| GET    | `/:productId`                 | Product by prefixed ID |
| GET    | `/:productId/reviews`         | Paginated product reviews |
| POST   | `/:productId/reviews`         | Submit review (auth, verified purchase) |
| GET    | `/categories/:categoryId`     | Products by category (includes subcategories) |

### GET /products — Query Parameters
| Param     | Type    | Description |
|-----------|---------|-------------|
| page      | integer | Default: 1  |
| limit     | integer | Default: 20, max: 100 |
| category  | string  | categoryId  |
| brand     | string  | Brand name (regex match) |
| minPrice  | integer | In paise    |
| maxPrice  | integer | In paise    |
| rating    | number  | Min avg rating (1–5) |
| inStock   | boolean | Only in-stock |
| tags      | string  | Comma-separated |
| sort      | string  | `price_asc` \| `price_desc` \| `newest` \| `rating` \| `popularity` |

---

## Categories `/api/categories`
> Public, cached 10 minutes

| Method | Path     | Description |
|--------|----------|-------------|
| GET    | `/`      | Full nested category tree |
| GET    | `/tree`  | Alias for `/` |
| GET    | `/:slug` | Category + subcategories by slug |

---

## Cart `/api/cart`
> All routes require authentication

| Method | Path              | Description |
|--------|-------------------|-------------|
| GET    | `/`               | Cart with populated products and totals |
| POST   | `/items`          | Add item (increments if exists) |
| PATCH  | `/items/:productId` | Update quantity (0 = remove) |
| DELETE | `/items/:productId` | Remove item |
| DELETE | `/`               | Clear cart |
| POST   | `/coupon`         | Apply coupon, recalculate totals |
| DELETE | `/coupon`         | Remove coupon |

### Cart Totals Calculation
```
subtotal = sum(item.price × item.quantity)
discount = coupon.type === 'percentage'
             ? min(subtotal × value/100, maxDiscount)
             : coupon.value
tax      = (subtotal - discount) × 0.18   // 18% GST
total    = (subtotal - discount) + tax
```

---

## Wishlist `/api/wishlist`
> All routes require authentication

| Method | Path                  | Description |
|--------|-----------------------|-------------|
| GET    | `/`                   | Wishlist with product details |
| POST   | `/:productId`         | Add product (idempotent) |
| DELETE | `/:productId`         | Remove product |
| GET    | `/check/:productId`   | `{ inWishlist: true/false }` |

---

## Addresses `/api/addresses`
> All routes require authentication

| Method | Path                      | Description |
|--------|---------------------------|-------------|
| GET    | `/`                       | All user addresses (default first) |
| POST   | `/`                       | Create address (auto-default if first) |
| PATCH  | `/:addressId`             | Update address fields |
| DELETE | `/:addressId`             | Delete (promotes next to default) |
| PATCH  | `/:addressId/default`     | Set as default |

---

## Orders `/api/orders`
> All routes require authentication

| Method | Path                   | Description |
|--------|------------------------|-------------|
| POST   | `/`                    | Place order (see flow below) |
| GET    | `/`                    | User's orders, paginated + filtered + sorted |
| GET    | `/:orderId`            | Order detail |
| POST   | `/:orderId/cancel`     | Cancel (pending/confirmed only) |
| POST   | `/:orderId/return`     | Return request (delivered, within 7 days, predefined reasons) |

### GET /orders — Query Parameters
| Param     | Type     | Description |
|-----------|----------|-------------|
| status    | string   | Filter by order status |
| sort      | string   | `createdAt_desc` (default) \| `createdAt_asc` \| `total_desc` \| `total_asc` |
| fromDate  | ISO date | Orders placed on or after this date |
| toDate    | ISO date | Orders placed on or before this date |
| minTotal  | integer  | Min order total in paise |
| maxTotal  | integer  | Max order total in paise |
| page      | integer  | Default: 1 |
| limit     | integer  | Default: 20 |

### Return Reasons (predefined enum)
`Damaged product` · `Defective product` · `Incorrect item` · `No longer needed` · `Better price available` · `Other`

### Order Placement Flow
```
POST /orders
  { addressId, paymentMethod: "razorpay"|"cod", couponCode? }

  1. Validates cart non-empty
  2. Atomically decrements stock for all items
  3. Snapshots prices, address, coupon into order document
  4a. Razorpay → creates Razorpay order → returns razorpayOrderId + keyId
  4b. COD → order status = "confirmed", email sent
  5. Cart cleared

Response (Razorpay):
  { orderId, total, razorpayOrderId, keyId }

Response (COD):
  { orderId, total }
```

### Order Status Lifecycle
```
pending → confirmed → processing → shipped → out_for_delivery → delivered
                                                                      ↓
                                                                  returned → refunded
canceled (from pending/confirmed) → refund if paid
```

---

## Payments `/api/payments`

| Method | Path                          | Auth   | Description |
|--------|-------------------------------|--------|-------------|
| POST   | `/verify`                     | Bearer | Verify Razorpay payment signature |
| POST   | `/webhook/razorpay`           | —      | Razorpay webhook (signature-verified) |

### Razorpay Payment Flow
```
1. Client: opens Razorpay checkout with razorpayOrderId
2. Client: on success → POST /payments/verify
           { razorpayOrderId, razorpayPaymentId, razorpaySignature }
3. Backend: verifies HMAC-SHA256 signature
4. Backend: marks payment "paid", order "confirmed", sends email
5. Webhook: backup — handles payment.captured / payment.failed / refund.processed
```

### POST /payments/verify
```json
// Request
{
  "razorpayOrderId": "order_NxZuMkPjQrLw12",
  "razorpayPaymentId": "pay_Pq8rStUvWxYz34",
  "razorpaySignature": "abc123..."
}
// 200 Response
{ "success": true, "message": "Payment verified", "data": { "orderId": "ORD-K4L5M6" } }
```

---

## Coupons `/api/coupons`

| Method | Path        | Auth   | Description |
|--------|-------------|--------|-------------|
| POST   | `/validate` | Bearer | Validate coupon against current cart |

### POST /coupons/validate
Always returns 200 — check the `valid` field:
```json
// Valid coupon
{ "data": { "valid": true, "discount": 26980, "message": "You save ₹269.80" } }

// Invalid coupon
{ "data": { "valid": false, "message": "Coupon has expired" } }
```

---

## Reviews
Reviews are submitted via `POST /products/:productId/reviews` (auth required).
- One review per user per product
- Must have a delivered order containing the product
- `isVerifiedPurchase` is auto-set to `true` if order status is `delivered`

---

## Notifications `/api/notifications`
> All routes require authentication. Uses cursor-based pagination.

| Method | Path                           | Description |
|--------|--------------------------------|-------------|
| GET    | `/`                            | Notifications (cursor-based) |
| GET    | `/unread-count`                | `{ count: 5 }` |
| PATCH  | `/read-all`                    | Mark all read |
| PATCH  | `/:notificationId/read`        | Mark one read |
| DELETE | `/:notificationId`             | Delete one |
| POST   | `/push-tokens`                 | Register Expo push token (`token` required → 400 if missing) |
| DELETE | `/push-tokens`                 | Unregister push token (`token` required → 400 if missing) |

### Cursor Pagination
```
GET /notifications?limit=20
→ { notifications: [...], hasMore: true, nextCursor: "665f4abc..." }

GET /notifications?limit=20&cursor=665f4abc...
→ next page
```

---

## Admin `/api/admin`
> All routes require authentication + `role: "admin"`

### Dashboard
| Method | Path       | Description |
|--------|------------|-------------|
| GET    | `/stats`   | Revenue, orders by status, top products, low-stock alerts (cached 30s) |

### Products
| Method | Path                               | Description |
|--------|------------------------------------|-------------|
| GET    | `/products`                        | All products incl. drafts (`search` matches name, brand, SKU) |
| POST   | `/products`                        | Create product (multipart) |
| PATCH  | `/products/:productId`             | Update fields |
| POST   | `/products/:productId/images`      | Add images |
| DELETE | `/products/:productId/images/:publicId` | Remove image from Cloudinary |
| PATCH  | `/products/:productId/publish`     | `{ status: "published" \| "draft" }` |
| DELETE | `/products/:productId`             | Soft-delete |

### Categories
| Method | Path                        | Description |
|--------|-----------------------------|-------------|
| POST   | `/categories`               | Create category |
| PATCH  | `/categories/:categoryId`   | Update category |
| DELETE | `/categories/:categoryId`   | Delete (rejected if products exist) |

### Orders
| Method | Path                          | Description |
|--------|-------------------------------|-------------|
| GET    | `/orders`                     | All orders (filter by status, userId) |
| GET    | `/orders/:orderId`            | Full order detail |
| PATCH  | `/orders/:orderId/status`     | Update status, tracking, send email |

#### PATCH /admin/orders/:orderId/status
```json
{
  "status": "shipped",
  "trackingNumber": "TRK123456789",
  "estimatedDelivery": "2024-06-10T00:00:00Z",
  "note": "Dispatched via BlueDart"
}
```
- Status `shipped` → sends shipment email to customer
- Status `delivered` → sends delivery email to customer
- All status changes → in-app notification sent

### Coupons
| Method | Path                      | Description |
|--------|---------------------------|-------------|
| GET    | `/coupons`                | List all |
| POST   | `/coupons`                | Create |
| PATCH  | `/coupons/:couponId`      | Update |
| DELETE | `/coupons/:couponId`      | Delete |

### Users
| Method | Path                | Description |
|--------|---------------------|-------------|
| GET    | `/users`            | Paginated user list (search by name/email) |
| PATCH  | `/users/:userId`    | Update role or ban/unban |

### Reviews
| Method | Path                      | Description |
|--------|---------------------------|-------------|
| GET    | `/reviews`                | All reviews (filter by isApproved) |
| PATCH  | `/reviews/:reviewId`      | `{ isApproved: true/false }` |
| DELETE | `/reviews/:reviewId`      | Permanent delete |

---

## Background Jobs (BullMQ)

| Queue        | Job                | Triggered by |
|--------------|--------------------|--------------|
| `email`      | `otp`              | Register, forgot-password |
| `email`      | `order-confirmed`  | COD order placed / payment verified |
| `email`      | `order-shipped`    | Admin sets status = shipped |
| `email`      | `order-delivered`  | Admin sets status = delivered |
| `email`      | `abandoned-cart`   | Hourly cron (cart inactive 24h) |
| `notification` | `order-status`   | Any order status change |
| `notification` | `low-stock`      | Stock ≤ lowStockThreshold after order |
| `notification` | `promo`          | Admin broadcast |

## Cron Jobs

| Schedule          | Task |
|-------------------|------|
| Every hour        | Find carts inactive for 24h → enqueue abandoned-cart email |
| Daily at midnight | Expire coupons past `validUntil` |
| Every 10 minutes  | Clean up expired OTPs from user documents |

---

## Cache Reference

| Key Pattern                  | TTL  | Invalidated on |
|------------------------------|------|----------------|
| `products:list:<md5>`        | 60s  | Any product write |
| `product:<slug>`             | 300s | Product update |
| `products:featured`          | 300s | Product update |
| `categories:tree`            | 600s | Category CRUD |
| `cart:<userId>`              | 300s | Any cart mutation |
| `user:<userId>`              | 300s | Profile update |
| `admin:stats`                | 30s  | TTL-based only |

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200  | OK |
| 201  | Created |
| 400  | Bad Request (business logic failure) |
| 401  | Unauthorized (missing/invalid token) |
| 403  | Forbidden (insufficient role) |
| 404  | Not Found |
| 409  | Conflict (duplicate key) |
| 422  | Unprocessable Entity (validation error) |
| 429  | Too Many Requests (rate limit) |
| 500  | Internal Server Error |
