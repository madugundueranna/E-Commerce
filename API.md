# E-Commerce API Documentation

**Base URL:** `http://<host>:5000/api`  
**Auth:** Bearer token in `Authorization` header  
**Content-Type:** `application/json`

---

## Response Format

All responses follow this shape:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "...",
  "data": { ... }
}
```

**Error response:**
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Invalid email" }]
}
```

---

## Authentication

### POST /auth/register
Create a new account. Sends OTP to email.

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "Secret123"
}
```
> Password must be 8+ chars with uppercase, lowercase, and a digit.

**Response `201`:**
```json
{
  "data": { "userId": "USR-abc123" }
}
```

---

### POST /auth/verify-otp
Verify email OTP and receive tokens.

**Body:**
```json
{
  "email": "john@example.com",
  "code": "482910"
}
```

**Response `200`:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": { "userId": "USR-abc123", "name": "John Doe", "email": "...", "role": "user" }
  }
}
```

---

### POST /auth/resend-otp
Resend OTP (60-second cooldown).

**Body:**
```json
{ "email": "john@example.com" }
```

---

### POST /auth/login
Login with email and password.

**Body:**
```json
{ "email": "john@example.com", "password": "Secret123" }
```

**Response `200`:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": { "userId": "...", "name": "...", "email": "...", "role": "user" }
  }
}
```

---

### POST /auth/refresh
Get a new access token using refresh token.

**Body:**
```json
{ "refreshToken": "eyJ..." }
```

**Response `200`:**
```json
{
  "data": { "accessToken": "eyJ...", "refreshToken": "eyJ..." }
}
```

---

### POST /auth/logout
Invalidate the current refresh token.

**Body:**
```json
{ "refreshToken": "eyJ..." }
```

---

### POST /auth/forgot-password
Send OTP to reset password.

**Body:**
```json
{ "email": "john@example.com" }
```

---

### POST /auth/reset-password
Reset password using OTP.

**Body:**
```json
{
  "email": "john@example.com",
  "code": "482910",
  "password": "NewSecret123"
}
```

---

## Users

> All `/users/*` routes require `Authorization: Bearer <token>`

### GET /users/me
Get the current user's profile.

**Response `200`:**
```json
{
  "data": {
    "user": {
      "userId": "USR-abc123",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "9876543210",
      "avatar": "https://res.cloudinary.com/...",
      "role": "user",
      "isVerified": true,
      "defaultAddress": { ... }
    }
  }
}
```

---

### PATCH /users/me
Update name or phone.

**Body (all optional):**
```json
{ "name": "Jane Doe", "phone": "9999999999" }
```

---

### POST /users/me/avatar
Upload profile picture. Send as `multipart/form-data`.

**Form field:** `avatar` (image file — jpg/png/gif)

**Response `200`:**
```json
{ "data": { "avatar": "https://res.cloudinary.com/..." } }
```

---

### PATCH /users/me/change-password

**Body:**
```json
{ "oldPassword": "Secret123", "newPassword": "NewSecret123" }
```

---

## Products

> Public — no auth required.

### GET /products
List products with filters.

**Query params (all optional):**

| Param | Type | Description |
|-------|------|-------------|
| `page` | number | Default 1 |
| `limit` | number | Default 20, max 100 |
| `category` | string | Category ID |
| `brand` | string | Brand name |
| `minPrice` | number | Min price filter |
| `maxPrice` | number | Max price filter |
| `rating` | number | Min rating (1–5) |
| `inStock` | boolean | Filter in-stock only |
| `tags` | string | Comma-separated tags |
| `sort` | string | `price_asc`, `price_desc`, `newest`, `rating`, `popularity` |

**Response `200`:**
```json
{
  "data": {
    "items": [
      {
        "productId": "PRD-xyz",
        "name": "...",
        "slug": "...",
        "price": 999,
        "discountPrice": 799,
        "thumbnail": "https://...",
        "rating": 4.2,
        "reviewCount": 18,
        "stock": 50,
        "brand": "Nike"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 150, "pages": 8 }
  }
}
```

---

### GET /products/search
Search products by name/description.

**Query params:**

| Param | Required | Description |
|-------|----------|-------------|
| `q` | Yes | Search term |
| `page`, `limit` | No | Pagination |

**Response `200`:** Same shape as `GET /products`

---

### GET /products/featured
Get featured products.

**Response `200`:**
```json
{ "data": { "products": [ { ...product } ] } }
```

---

### GET /products/:productId
Get full product detail by ID.

**Response `200`:**
```json
{
  "data": {
    "product": {
      "productId": "PRD-xyz",
      "name": "...",
      "description": "...",
      "price": 999,
      "discountPrice": 799,
      "images": ["https://...", "https://..."],
      "thumbnail": "https://...",
      "stock": 50,
      "rating": 4.2,
      "reviewCount": 18,
      "category": { "categoryId": "...", "name": "..." },
      "variants": [],
      "tags": [],
      "brand": "Nike"
    }
  }
}
```

---

### GET /products/slug/:slug
Get product by URL slug.

**Response `200`:** Same as `GET /products/:productId`

---

### GET /products/categories/:categoryId
List products in a category (includes subcategories).

**Query params:** `page`, `limit` (optional)

**Response `200`:** Same shape as `GET /products`

---

### GET /products/:productId/reviews
Get approved reviews for a product.

**Query params:** `page`, `limit` (optional)

**Response `200`:**
```json
{
  "data": {
    "reviews": [
      {
        "reviewId": "RVW-...",
        "rating": 5,
        "title": "Great product",
        "comment": "...",
        "user": { "name": "John", "avatar": "..." },
        "isVerifiedPurchase": true,
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 18, "pages": 2 }
  }
}
```

---

### POST /products/:productId/reviews
Submit a review. Requires auth + delivered order.

**Body:**
```json
{
  "rating": 5,
  "orderId": "ORD-abc123",
  "title": "Great product",
  "comment": "Really happy with this purchase."
}
```

**Response `201`:**
```json
{ "data": { "review": { "reviewId": "RVW-...", "rating": 5, ... } } }
```

---

## Categories

> Public — no auth required.

### GET /categories
Get full category tree.

**Response `200`:**
```json
{
  "data": {
    "categories": [
      {
        "categoryId": "CAT-abc",
        "name": "Electronics",
        "slug": "electronics",
        "children": [
          { "categoryId": "CAT-xyz", "name": "Phones", "slug": "phones", "children": [] }
        ]
      }
    ]
  }
}
```

---

### GET /categories/:slug
Get a single category with its subcategories.

**Response `200`:**
```json
{
  "data": {
    "category": { "categoryId": "...", "name": "...", "slug": "..." },
    "subcategories": [ { ... } ]
  }
}
```

---

## Cart

> All `/cart/*` routes require auth.

### GET /cart
Get the current user's cart.

**Response `200`:**
```json
{
  "data": {
    "cart": {
      "items": [
        {
          "productId": "PRD-xyz",
          "product": { "name": "...", "thumbnail": "...", "price": 999 },
          "quantity": 2,
          "price": 999
        }
      ],
      "subtotal": 1998,
      "discount": 200,
      "tax": 324,
      "total": 2122,
      "coupon": { "code": "SAVE10", "discount": 200 }
    }
  }
}
```

---

### POST /cart/items
Add a product to cart.

**Body:**
```json
{ "productId": "PRD-xyz", "quantity": 2, "variantId": "VAR-abc" }
```

**Response `200`:**
```json
{ "data": { "itemCount": 3, "total": 2122 } }
```

---

### PATCH /cart/items/:productId
Update quantity. Set to `0` to remove.

**Body:**
```json
{ "quantity": 3 }
```

---

### DELETE /cart/items/:productId
Remove a product from cart.

---

### DELETE /cart
Clear the entire cart.

---

### POST /cart/coupon
Apply a coupon code.

**Body:**
```json
{ "code": "SAVE10" }
```

**Response `200`:**
```json
{ "data": { "discount": 200, "total": 1922 } }
```

---

### DELETE /cart/coupon
Remove applied coupon.

---

## Wishlist

> All `/wishlist/*` routes require auth.

### GET /wishlist
Get all wishlisted products.

**Response `200`:**
```json
{
  "data": {
    "items": [
      {
        "product": {
          "productId": "PRD-xyz",
          "name": "...",
          "thumbnail": "...",
          "price": 999,
          "rating": 4.2,
          "stock": 10
        },
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

---

### GET /wishlist/check/:productId
Check if a product is wishlisted.

**Response `200`:**
```json
{ "data": { "inWishlist": true } }
```

---

### POST /wishlist/:productId
Add product to wishlist.

**Response `201`:** `{ "message": "Added to wishlist" }`

---

### DELETE /wishlist/:productId
Remove product from wishlist.

---

## Addresses

> All `/addresses/*` routes require auth.

### GET /addresses
Get all saved addresses.

**Response `200`:**
```json
{
  "data": {
    "addresses": [
      {
        "addressId": "ADR-abc",
        "fullName": "John Doe",
        "phone": "9876543210",
        "addressLine1": "123 Main St",
        "addressLine2": "Apt 4B",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "type": "home",
        "isDefault": true
      }
    ]
  }
}
```

---

### POST /addresses
Create a new address.

**Body:**
```json
{
  "fullName": "John Doe",
  "phone": "9876543210",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "type": "home"
}
```
> `type` options: `home`, `work`, `other`

**Response `201`:**
```json
{ "data": { "address": { "addressId": "ADR-abc", ... } } }
```

---

### PATCH /addresses/:addressId
Update an address (all fields optional).

---

### DELETE /addresses/:addressId
Delete an address.

---

### PATCH /addresses/:addressId/default
Set an address as the default.

---

## Orders

> All `/orders/*` routes require auth.

### POST /orders
Place a new order from the cart.

**Body:**
```json
{
  "addressId": "ADR-abc",
  "paymentMethod": "razorpay",
  "couponCode": "SAVE10"
}
```
> `paymentMethod`: `razorpay` or `cod`

**Response `201` (Razorpay):**
```json
{
  "data": {
    "orderId": "ORD-abc123",
    "total": 1922,
    "razorpayOrderId": "order_...",
    "keyId": "rzp_test_..."
  }
}
```

**Response `201` (COD):**
```json
{
  "data": {
    "orderId": "ORD-abc123",
    "total": 1922
  }
}
```

---

### GET /orders
List the current user's orders.

**Query params (all optional):**

| Param | Description |
|-------|-------------|
| `status` | Filter by order status |
| `sort` | `createdAt_desc`, `createdAt_asc`, `total_desc`, `total_asc` |
| `fromDate` | ISO date string |
| `toDate` | ISO date string |
| `minTotal`, `maxTotal` | Price range |
| `page`, `limit` | Pagination |

**Response `200`:**
```json
{
  "data": {
    "orders": [
      {
        "orderId": "ORD-abc123",
        "status": "delivered",
        "total": 1922,
        "subtotal": 1998,
        "discount": 200,
        "tax": 124,
        "payment": { "method": "razorpay", "status": "paid" },
        "items": [ { "productId": "...", "name": "...", "quantity": 2, "price": 999 } ],
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 5, "pages": 1 }
  }
}
```

---

### GET /orders/:orderId
Get full order details.

**Response `200`:** Full order object including address snapshot, items, payment info, tracking.

---

### POST /orders/:orderId/cancel
Cancel an order (only `pending` or `confirmed` status).

**Body (optional):**
```json
{ "reason": "Changed my mind" }
```

---

### POST /orders/:orderId/return
Request a return (only within 7 days of delivery).

**Body:**
```json
{ "reason": "Damaged product" }
```
> `reason` must be one of: `Damaged product`, `Defective product`, `Incorrect item`, `No longer needed`, `Better price available`, `Other`

---

## Payments

### POST /payments/verify
Verify Razorpay payment signature after checkout.  
**Requires auth.**

**Body:**
```json
{
  "razorpayOrderId": "order_...",
  "razorpayPaymentId": "pay_...",
  "razorpaySignature": "abc123..."
}
```

**Response `200`:**
```json
{ "data": { "orderId": "ORD-abc123" } }
```

---

### POST /payments/webhook/razorpay
Razorpay webhook endpoint. **No auth** — verified by HMAC signature.  
Send raw body. Handles: `payment.captured`, `payment.failed`, `refund.processed`.

---

## Coupons

### POST /coupons/validate
Check if a coupon is valid for the current cart.  
**Requires auth.**

**Body:**
```json
{ "code": "SAVE10" }
```

**Response `200`:**
```json
{
  "data": {
    "valid": true,
    "code": "SAVE10",
    "type": "percentage",
    "value": 10,
    "discount": 199,
    "message": "Coupon applied successfully"
  }
}
```

---

## Notifications

> All `/notifications/*` routes require auth.

### GET /notifications
Get notifications with cursor-based pagination.

**Query params (optional):**

| Param | Description |
|-------|-------------|
| `limit` | Number of results |
| `cursor` | Cursor from previous response for next page |

**Response `200`:**
```json
{
  "data": {
    "notifications": [
      {
        "notificationId": "NTF-abc",
        "title": "Order Shipped",
        "body": "Your order ORD-123 has been shipped.",
        "type": "order",
        "isRead": false,
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "hasMore": true,
    "nextCursor": "..."
  }
}
```

---

### GET /notifications/unread-count

**Response `200`:**
```json
{ "data": { "count": 3 } }
```

---

### PATCH /notifications/read-all
Mark all notifications as read.

---

### PATCH /notifications/:notificationId/read
Mark one notification as read.

---

### DELETE /notifications/:notificationId
Delete a notification.

---

### POST /notifications/push-tokens
Register a device push token.

**Body:**
```json
{ "token": "ExponentPushToken[xxx]" }
```

---

### DELETE /notifications/push-tokens
Unregister a device push token.

**Body:**
```json
{ "token": "ExponentPushToken[xxx]" }
```

---

## Admin

> All `/admin/*` routes require auth + `role: "admin"`.

### GET /admin/stats
Dashboard stats.

**Response `200`:**
```json
{
  "data": {
    "stats": {
      "totalUsers": 250,
      "ordersByStatus": { "pending": 5, "delivered": 120, "canceled": 10 },
      "revenue": { "today": 5000, "week": 35000, "month": 140000, "total": 980000 },
      "topProducts": [ { "name": "...", "sold": 45 } ],
      "lowStockAlerts": [ { "productId": "...", "name": "...", "stock": 2 } ]
    }
  }
}
```

---

### Products (Admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/products` | List all products (includes drafts). Query: `search`, `status`, `page`, `limit` |
| POST | `/admin/products` | Create a product |
| PATCH | `/admin/products/:productId` | Update product fields |
| POST | `/admin/products/:productId/images` | Upload images (`multipart/form-data`) |
| DELETE | `/admin/products/:productId/images/:publicId` | Delete one image |
| PATCH | `/admin/products/:productId/publish` | Set status: `draft` or `published` |
| DELETE | `/admin/products/:productId` | Soft-delete product |

**POST /admin/products body:**
```json
{
  "name": "Running Shoes",
  "description": "Lightweight and durable.",
  "category": "CAT-abc",
  "price": 2999,
  "discountPrice": 1999,
  "stock": 100,
  "sku": "SHOE-RUN-001",
  "brand": "Nike",
  "tags": ["running", "sports"]
}
```

---

### Categories (Admin)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/categories` | Create category |
| PATCH | `/admin/categories/:categoryId` | Update category |
| DELETE | `/admin/categories/:categoryId` | Delete category (fails if products exist) |

**POST /admin/categories body:**
```json
{
  "name": "Footwear",
  "description": "All kinds of footwear",
  "parent": "CAT-parent"
}
```

---

### Orders (Admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/orders` | List all orders. Query: `status`, `userId`, `page`, `limit` |
| GET | `/admin/orders/:orderId` | Full order detail |
| PATCH | `/admin/orders/:orderId/status` | Update order status |

**PATCH /admin/orders/:orderId/status body:**
```json
{
  "status": "shipped",
  "trackingNumber": "IND123456789",
  "estimatedDelivery": "2024-01-10T00:00:00Z",
  "note": "Dispatched via Blue Dart"
}
```
> `status` options: `pending`, `confirmed`, `processing`, `shipped`, `out_for_delivery`, `delivered`, `canceled`, `returned`, `refunded`

---

### Coupons (Admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/coupons` | List all coupons |
| POST | `/admin/coupons` | Create coupon |
| PATCH | `/admin/coupons/:couponId` | Update coupon |
| DELETE | `/admin/coupons/:couponId` | Delete coupon |

**POST /admin/coupons body:**
```json
{
  "code": "SAVE10",
  "type": "percentage",
  "value": 10,
  "validUntil": "2024-12-31T23:59:59Z",
  "minOrderAmount": 500,
  "maxDiscount": 300,
  "usageLimit": 100,
  "perUserLimit": 1
}
```
> `type`: `percentage` or `flat`

---

### Users (Admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/users` | List users. Query: `search`, `page`, `limit` |
| PATCH | `/admin/users/:userId` | Update role or active status |

**PATCH /admin/users/:userId body:**
```json
{ "role": "admin", "isActive": false }
```

---

### Reviews (Admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/reviews` | List reviews. Query: `isApproved`, `page`, `limit` |
| PATCH | `/admin/reviews/:reviewId` | Approve or reject a review |
| DELETE | `/admin/reviews/:reviewId` | Delete a review |

**PATCH /admin/reviews/:reviewId body:**
```json
{ "isApproved": true }
```

---

## Order Status Flow

```
pending → confirmed → processing → shipped → out_for_delivery → delivered
    ↓           ↓
  canceled    canceled
                                                                    ↓
                                                                returned → refunded
```

- **COD orders**: Auto-move to `confirmed` on placement
- **Razorpay orders**: Stay `pending` until payment verified
- **Cancellation**: Only from `pending` or `confirmed`
- **Return**: Only from `delivered`, within 7 days

---

## ID Prefixes

| Entity | Prefix | Example |
|--------|--------|---------|
| User | `USR-` | `USR-a1b2c3` |
| Product | `PRD-` | `PRD-d4e5f6` |
| Order | `ORD-` | `ORD-g7h8i9` |
| Address | `ADR-` | `ADR-j0k1l2` |
| Category | `CAT-` | `CAT-m3n4o5` |
| Review | `RVW-` | `RVW-p6q7r8` |
| Notification | `NTF-` | `NTF-s9t0u1` |
| Payment | `PAY-` | `PAY-v2w3x4` |
| Coupon | `CPN-` | `CPN-y5z6a7` |

---

## Rate Limits

- Auth endpoints (`/auth/*`): **20 requests per 15 minutes** per IP
- All other endpoints: no explicit limit

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Secret for access tokens |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens |
| `JWT_ACCESS_EXPIRY` | Access token TTL (e.g. `15m`) |
| `JWT_REFRESH_EXPIRY` | Refresh token TTL (e.g. `7d`) |
| `OTP_TTL_MINUTES` | OTP expiry in minutes (default 10) |
| `SMTP_HOST` | Email SMTP host |
| `SMTP_PORT` | Email SMTP port |
| `SMTP_USER` | Email SMTP username |
| `SMTP_PASS` | Email SMTP password |
| `SMTP_FROM` | From address for emails |
| `REDIS_URL` | Redis connection URL |
| `RAZORPAY_KEY_ID` | Razorpay public key |
| `RAZORPAY_KEY_SECRET` | Razorpay secret key |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
