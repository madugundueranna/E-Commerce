/**
 * Migration: addCartWishlistIds
 *
 * Backfills `cartId` on every Cart document that lacks one,
 * and `wishlistId` on every Wishlist document that lacks one.
 *
 * Safe to run multiple times (idempotent).
 *
 * Usage:
 *   node src/migrations/addCartWishlistIds.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce';

// ── ID generators (inline, no circular imports) ─────────────────────────────
const genNumericId = (prefix, digits = 6) => {
  const num = Math.floor(Math.random() * (Math.pow(10, digits) - 1)) + 1;
  return `${prefix}${String(num).padStart(digits, '0')}`;
};
const generateCartId = () => genNumericId('CART');
const generateWishlistId = () => genNumericId('WISH');

// ── Minimal schemas (avoid triggering app-level hooks) ──────────────────────
const cartSchema = new mongoose.Schema({ cartId: String }, { strict: false });
const wishlistSchema = new mongoose.Schema({ wishlistId: String }, { strict: false });
const Cart = mongoose.model('Cart', cartSchema);
const Wishlist = mongoose.model('Wishlist', wishlistSchema);

// ── Collision-safe ID generator ──────────────────────────────────────────────
async function uniqueCartId(usedSet) {
  let id;
  do {
    id = generateCartId();
  } while (
    usedSet.has(id) ||
    (await Cart.exists({ cartId: id }))
  );
  usedSet.add(id);
  return id;
}

async function uniqueWishlistId(usedSet) {
  let id;
  do {
    id = generateWishlistId();
  } while (
    usedSet.has(id) ||
    (await Wishlist.exists({ wishlistId: id }))
  );
  usedSet.add(id);
  return id;
}

// ── Migration runner ─────────────────────────────────────────────────────────
async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB:', MONGODB_URI);

  // ── CART ──────────────────────────────────────────────────────────────────
  const cartsMissing = await Cart.find({ cartId: { $exists: false } }).select('_id').lean();
  console.log(`Carts missing cartId: ${cartsMissing.length}`);

  if (cartsMissing.length > 0) {
    const usedCartIds = new Set(
      (await Cart.find({ cartId: { $exists: true } }).select('cartId').lean()).map((c) => c.cartId)
    );

    let cartFixed = 0;
    for (const { _id } of cartsMissing) {
      const cartId = await uniqueCartId(usedCartIds);
      await Cart.updateOne({ _id }, { $set: { cartId } });
      cartFixed++;
      if (cartFixed % 50 === 0) console.log(`   … ${cartFixed}/${cartsMissing.length} carts updated`);
    }
    console.log(`✅  Backfilled cartId on ${cartFixed} cart(s)`);
  } else {
    console.log('✅  All carts already have cartId — nothing to do');
  }

  // ── WISHLIST ──────────────────────────────────────────────────────────────
  const wishMissing = await Wishlist.find({ wishlistId: { $exists: false } }).select('_id').lean();
  console.log(` Wishlists missing wishlistId: ${wishMissing.length}`);

  if (wishMissing.length > 0) {
    const usedWishIds = new Set(
      (await Wishlist.find({ wishlistId: { $exists: true } }).select('wishlistId').lean()).map((w) => w.wishlistId)
    );

    let wishFixed = 0;
    for (const { _id } of wishMissing) {
      const wishlistId = await uniqueWishlistId(usedWishIds);
      await Wishlist.updateOne({ _id }, { $set: { wishlistId } });
      wishFixed++;
      if (wishFixed % 50 === 0) console.log(`   … ${wishFixed}/${wishMissing.length} wishlists updated`);
    }
    console.log(`✅  Backfilled wishlistId on ${wishFixed} wishlist item(s)`);
  } else {
    console.log('✅  All wishlists already have wishlistId — nothing to do');
  }

  // ── Indexes ───────────────────────────────────────────────────────────────
  console.log('🔧  Ensuring unique indexes on cartId and wishlistId …');
  await Cart.collection.createIndex({ cartId: 1 }, { unique: true, sparse: true });
  await Wishlist.collection.createIndex({ wishlistId: 1 }, { unique: true, sparse: true });
  console.log('✅  Indexes ready');

  await mongoose.disconnect();
  console.log('🏁  Migration complete');
}

run().catch((err) => {
  console.error('❌  Migration failed:', err.message);
  process.exit(1);
});
