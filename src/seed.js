import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import connectDB from './config/db.js';
import User from './modules/users/user.model.js';
import Category from './modules/categories/category.model.js';
import Product from './modules/products/product.model.js';
import Coupon from './modules/coupons/coupon.model.js';
import Order from './modules/orders/order.model.js';
import Payment from './modules/payments/payment.model.js';
import Cart from './modules/cart/cart.model.js';
import Review from './modules/reviews/review.model.js';
import Wishlist from './modules/wishlist/wishlist.model.js';
import Address from './modules/addresses/address.model.js';
import Notification from './modules/notifications/notification.model.js';
import slugify from './utils/slugify.js';
import { generatePaymentId } from './utils/idGenerator.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } from './common/Constants.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Seeding is not allowed in production');
  process.exit(1);
}

const SHARED_PASSWORD = 'Password123!';

const categoryData = [
  { name: 'Electronics', subs: ['Mobiles', 'Laptops', 'Accessories'] },
  { name: 'Fashion', subs: ['Men', 'Women', 'Kids'] },
  { name: 'Home & Kitchen', subs: ['Furniture', 'Cookware', 'Decor'] },
  { name: 'Books', subs: ['Fiction', 'Non-Fiction', 'Academics'] },
  { name: 'Sports', subs: ['Outdoor', 'Fitness', 'Team Sports'] },
  { name: 'Beauty', subs: ['Skincare', 'Haircare', 'Makeup'] },
  { name: 'Toys', subs: ['Board Games', 'Action Figures', 'Educational'] },
  { name: 'Groceries', subs: ['Snacks', 'Beverages', 'Staples'] },
];

const productTemplates = [
  { name: 'iPhone 15 Pro', cat: 'Mobiles', price: 134900, compareAtPrice: 149900, brand: 'Apple', stock: 50, tags: ['smartphone', 'ios', 'apple'], specs: [{ key: 'Storage', value: '256GB' }, { key: 'Color', value: 'Titanium' }] },
  { name: 'Samsung Galaxy S24', cat: 'Mobiles', price: 79999, compareAtPrice: 89999, brand: 'Samsung', stock: 75, tags: ['smartphone', 'android', 'samsung'], specs: [{ key: 'RAM', value: '8GB' }, { key: 'Battery', value: '4000mAh' }] },
  { name: 'MacBook Pro 14"', cat: 'Laptops', price: 189900, compareAtPrice: 199900, brand: 'Apple', stock: 20, tags: ['laptop', 'macos', 'apple'], specs: [{ key: 'Chip', value: 'M3 Pro' }, { key: 'RAM', value: '18GB' }] },
  { name: 'Dell XPS 15', cat: 'Laptops', price: 149999, compareAtPrice: 165000, brand: 'Dell', stock: 15, tags: ['laptop', 'windows', 'dell'], specs: [{ key: 'Processor', value: 'Intel i9' }, { key: 'Display', value: 'OLED 4K' }] },
  { name: 'Sony WH-1000XM5', cat: 'Accessories', price: 29990, compareAtPrice: 34990, brand: 'Sony', stock: 100, tags: ['headphones', 'noise-cancelling', 'wireless'], specs: [{ key: 'Battery Life', value: '30 hours' }] },
  { name: 'Levi\'s 501 Jeans', cat: 'Men', price: 3999, compareAtPrice: 5499, brand: 'Levi\'s', stock: 200, tags: ['jeans', 'men', 'denim'], variants: [{ name: 'Size', options: ['28', '30', '32', '34', '36'] }, { name: 'Color', options: ['Blue', 'Black', 'Grey'] }] },
  { name: 'Nike Air Max 270', cat: 'Men', price: 12995, compareAtPrice: 14995, brand: 'Nike', stock: 150, tags: ['shoes', 'running', 'nike'], variants: [{ name: 'Size', options: ['6', '7', '8', '9', '10', '11'] }] },
  { name: 'Zara Floral Dress', cat: 'Women', price: 2999, compareAtPrice: 4499, brand: 'Zara', stock: 120, tags: ['dress', 'women', 'floral'], variants: [{ name: 'Size', options: ['XS', 'S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['Red', 'Blue', 'White'] }] },
  { name: 'Instant Pot Duo 7-in-1', cat: 'Cookware', price: 8999, compareAtPrice: 12999, brand: 'Instant Pot', stock: 60, tags: ['kitchen', 'pressure-cooker', 'cooking'], specs: [{ key: 'Capacity', value: '5.7L' }] },
  { name: 'IKEA KALLAX Shelf', cat: 'Furniture', price: 7999, compareAtPrice: 9999, brand: 'IKEA', stock: 30, tags: ['furniture', 'storage', 'shelf'], specs: [{ key: 'Dimensions', value: '77×147 cm' }, { key: 'Color', value: 'White' }] },
  { name: 'Atomic Habits', cat: 'Non-Fiction', price: 499, compareAtPrice: 699, brand: 'Penguin', stock: 500, tags: ['self-help', 'productivity', 'habits'] },
  { name: 'The Alchemist', cat: 'Fiction', price: 299, compareAtPrice: 450, brand: 'HarperCollins', stock: 400, tags: ['fiction', 'novel', 'classic'] },
  { name: 'Yoga Mat Premium', cat: 'Fitness', price: 1999, compareAtPrice: 2999, brand: 'Decathlon', stock: 200, tags: ['yoga', 'fitness', 'mat'], specs: [{ key: 'Thickness', value: '6mm' }, { key: 'Material', value: 'TPE' }] },
  { name: 'Protein Shake Chocolate', cat: 'Fitness', price: 2499, compareAtPrice: 2999, brand: 'MuscleBlaze', stock: 300, tags: ['protein', 'supplement', 'fitness'], variants: [{ name: 'Flavor', options: ['Chocolate', 'Vanilla', 'Strawberry'] }] },
  { name: 'Cetaphil Moisturiser', cat: 'Skincare', price: 399, compareAtPrice: 549, brand: 'Cetaphil', stock: 400, tags: ['skincare', 'moisturiser', 'face'] },
  { name: 'Maybelline Lipstick', cat: 'Makeup', price: 249, compareAtPrice: 349, brand: 'Maybelline', stock: 500, tags: ['lipstick', 'makeup', 'beauty'], variants: [{ name: 'Shade', options: ['Red', 'Nude', 'Pink', 'Berry'] }] },
  { name: 'LEGO Classic Bricks', cat: 'Educational', price: 1499, compareAtPrice: 1999, brand: 'LEGO', stock: 150, tags: ['lego', 'toys', 'educational'], specs: [{ key: 'Pieces', value: '485' }, { key: 'Age', value: '4+' }] },
  { name: 'Monopoly Board Game', cat: 'Board Games', price: 849, compareAtPrice: 1199, brand: 'Hasbro', stock: 100, tags: ['board-game', 'family', 'monopoly'] },
  { name: 'Lay\'s Classic Chips', cat: 'Snacks', price: 20, compareAtPrice: 25, brand: 'Lay\'s', stock: 1000, tags: ['chips', 'snacks', 'lays'] },
  { name: 'Nescafe Classic Coffee', cat: 'Beverages', price: 299, compareAtPrice: 350, brand: 'Nescafe', stock: 800, tags: ['coffee', 'beverage', 'instant'] },
  { name: 'BoAt Rockerz 450', cat: 'Accessories', price: 1499, compareAtPrice: 2999, brand: 'boAt', stock: 300, tags: ['headphones', 'bluetooth', 'boat'] },
  { name: 'Realme 12 Pro', cat: 'Mobiles', price: 26999, compareAtPrice: 29999, brand: 'Realme', stock: 80, tags: ['smartphone', 'android', 'realme'], specs: [{ key: 'Camera', value: '108MP' }] },
  { name: 'HP Pavilion 15', cat: 'Laptops', price: 59999, compareAtPrice: 69999, brand: 'HP', stock: 25, tags: ['laptop', 'hp', 'windows'], specs: [{ key: 'RAM', value: '16GB' }, { key: 'Storage', value: '512GB SSD' }] },
  { name: 'Adidas Track Pants', cat: 'Men', price: 1999, compareAtPrice: 2999, brand: 'Adidas', stock: 180, tags: ['pants', 'sportswear', 'adidas'], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL', 'XXL'] }] },
  { name: 'H&M Kurta Set', cat: 'Women', price: 1799, compareAtPrice: 2499, brand: 'H&M', stock: 130, tags: ['kurta', 'ethnic', 'women'], variants: [{ name: 'Size', options: ['XS', 'S', 'M', 'L'] }, { name: 'Color', options: ['Green', 'Yellow', 'Blue'] }] },
];

const seed = async () => {
  await connectDB();
  console.log('Clearing collections...');
  await Promise.all([
    User.deleteMany(), Category.deleteMany(), Product.deleteMany(),
    Coupon.deleteMany(), Order.deleteMany(), Payment.deleteMany(),
    Cart.deleteMany(), Review.deleteMany(), Wishlist.deleteMany(),
    Address.deleteMany(), Notification.deleteMany(),
  ]);

  // ── Users ──
  const hashedPassword = await bcrypt.hash(SHARED_PASSWORD, 10);
  const adminUser = await User.create({
    name: 'Admin User',
    email: process.env.ADMIN_EMAIL || 'admin@shopapp.com',
    password: SHARED_PASSWORD,
    role: 'admin',
    isVerified: true,
    isActive: true,
  });

  const regularUsers = [];
  for (let i = 0; i < 10; i++) {
    const u = await User.create({
      name: `User ${i + 1}`,
      email: `user${i + 1}@shopapp.com`,
      password: SHARED_PASSWORD,
      phone: `98765${String(i).padStart(5, '0')}`,
      role: 'user',
      isVerified: true,
      isActive: true,
    });
    regularUsers.push(u);
  }
  console.log(`Created ${regularUsers.length + 1} users`);

  // ── Categories ──
  const categoryMap = {};
  for (const { name, subs } of categoryData) {
    const parent = await Category.create({ name, slug: slugify(name), isActive: true });
    categoryMap[name] = parent;
    for (const subName of subs) {
      const sub = await Category.create({ name: subName, slug: slugify(`${name}-${subName}`), parent: parent._id, isActive: true });
      categoryMap[subName] = sub;
    }
  }
  console.log(`Created categories`);

  // ── Products ──
  const products = [];
  for (const tmpl of productTemplates) {
    const cat = categoryMap[tmpl.cat];
    if (!cat) continue;
    const slug = slugify(tmpl.name);
    const product = await Product.create({
      name: tmpl.name,
      slug,
      description: `${tmpl.name} — high quality product in the ${tmpl.cat} category. Perfect for everyday use with premium build quality and excellent performance.`,
      shortDescription: `Best ${tmpl.name} available at great price`,
      category: cat._id,
      brand: tmpl.brand || 'Generic',
      price: tmpl.price,
      compareAtPrice: tmpl.compareAtPrice,
      images: [{ url: `https://placehold.co/600x600?text=${encodeURIComponent(tmpl.name)}`, publicId: `product_${slug}` }],
      thumbnail: `https://placehold.co/600x600?text=${encodeURIComponent(tmpl.name)}`,
      stock: tmpl.stock,
      sku: `SKU-${slug.toUpperCase().slice(0, 8)}-${Date.now().toString().slice(-4)}`,
      variants: tmpl.variants || [],
      specifications: tmpl.specs || [],
      tags: tmpl.tags || [],
      status: 'published',
      isActive: true,
      isFeatured: Math.random() > 0.7,
    });
    products.push(product);
  }
  console.log(`Created ${products.length} products`);

  // ── Coupons ──
  const couponItems = [
    {
      code: 'WELCOME20',
      type: 'percentage',
      value: 20,
      maxDiscount: 50000,
      minOrderAmount: 50000,
      usageLimit: 1000,
      perUserLimit: 1,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'FLAT500',
      type: 'flat',
      value: 50000,
      minOrderAmount: 200000,
      usageLimit: 500,
      perUserLimit: 2,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'SAVE10',
      type: 'percentage',
      value: 10,
      maxDiscount: 20000,
      usageLimit: 2000,
      perUserLimit: 3,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'FLAT200',
      type: 'flat',
      value: 20000,
      minOrderAmount: 100000,
      usageLimit: 300,
      perUserLimit: 1,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'NEWUSER30',
      type: 'percentage',
      value: 30,
      maxDiscount: 100000,
      minOrderAmount: 80000,
      usageLimit: 100,
      perUserLimit: 1,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  ];
  for (const c of couponItems) await Coupon.create(c);
  console.log('Created coupons');

  // ── Addresses for users ──
  const addressDocs = [];
  for (const user of regularUsers.slice(0, 5)) {
    const addr = await Address.create({
      user: user._id,
      fullName: user.name,
      phone: user.phone || '9876543210',
      addressLine1: `${Math.floor(Math.random() * 999) + 1} Sample Street`,
      city: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai'][Math.floor(Math.random() * 5)],
      state: ['Maharashtra', 'Delhi', 'Karnataka', 'Telangana', 'Tamil Nadu'][Math.floor(Math.random() * 5)],
      pincode: `5${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
      type: 'home',
      isDefault: true,
    });
    addressDocs.push({ user, address: addr });
    await User.findByIdAndUpdate(user._id, { defaultAddress: addr._id });
  }
  console.log('Created addresses');

  // ── Orders in various statuses ──
  const statuses = [ORDER_STATUS.DELIVERED, ORDER_STATUS.SHIPPED, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PENDING, ORDER_STATUS.CANCELED];
  for (let i = 0; i < 5; i++) {
    const { user, address } = addressDocs[i] || addressDocs[0];
    const product = products[i % products.length];
    const status = statuses[i];
    const quantity = Math.floor(Math.random() * 3) + 1;
    const itemPrice = product.price;
    const subtotal = itemPrice * quantity;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    const order = await Order.create({
      user: user._id,
      items: [{ product: product._id, name: product.name, image: product.thumbnail, price: itemPrice, quantity }],
      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        addressLine1: address.addressLine1,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        country: address.country,
      },
      status,
      statusHistory: [{ status: ORDER_STATUS.CONFIRMED }, ...(status !== ORDER_STATUS.PENDING ? [{ status }] : [])],
      subtotal,
      tax,
      total,
      trackingNumber: status === ORDER_STATUS.SHIPPED || status === ORDER_STATUS.DELIVERED ? `TRK${Date.now()}` : undefined,
    });

    const payment = await Payment.create({
      paymentId: generatePaymentId(),
      order: order._id,
      user: user._id,
      method: PAYMENT_METHOD.COD,
      amount: total,
      status: status === ORDER_STATUS.DELIVERED || status === ORDER_STATUS.SHIPPED ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
    });

    order.payment = payment._id;
    await order.save();

    // Add a review for delivered orders
    if (status === ORDER_STATUS.DELIVERED) {
      await Review.create({
        user: user._id,
        product: product._id,
        order: order._id,
        rating: Math.floor(Math.random() * 2) + 4,
        title: 'Great product!',
        comment: 'Really happy with this purchase. Quality is excellent.',
        isVerifiedPurchase: true,
        isApproved: true,
      });
      await Product.findByIdAndUpdate(product._id, { avgRating: 4.5, ratingCount: 1 });
    }
  }
  console.log('Created sample orders');

  console.log('\n✅ Seed complete!');
  console.log('Admin:', process.env.ADMIN_EMAIL || 'admin@shopapp.com', '| Password:', SHARED_PASSWORD);
  console.log('Users: user1@shopapp.com … user10@shopapp.com | Password:', SHARED_PASSWORD);
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  mongoose.disconnect();
  process.exit(1);
});
