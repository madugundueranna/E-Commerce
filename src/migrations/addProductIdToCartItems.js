/**
 * Migration: addProductIdToCartItems
 *
 * Converts existing cart items from:
 *   { product: ObjectId, price, quantity, variant }
 * to:
 *   { productId: 'PRD-XXX', name: '...', thumbnail: '...', price, quantity, variant }
 *
 * Safe to run multiple times (idempotent — skips items that already have productId).
 *
 * Usage:
 *   node src/migrations/addProductIdToCartItems.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce';

// ── Minimal schemas to avoid triggering app-level hooks ─────────────────────
const cartSchema = new mongoose.Schema(
  {
    cartId: String,
    user: mongoose.Schema.Types.ObjectId,
    items: [new mongoose.Schema({}, { strict: false, _id: false })],
  },
  { strict: false }
);

const productSchema = new mongoose.Schema(
  { productId: String, name: String, thumbnail: String },
  { strict: false }
);

const Cart    = mongoose.model('Cart',    cartSchema);
const Product = mongoose.model('Product', productSchema);

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅  Connected to MongoDB:', MONGODB_URI);

  // Find carts that have at least one item still using ObjectId (`product` field)
  const carts = await Cart.find({ 'items.product': { $exists: true } }).lean();
  console.log(`🛒  Carts with legacy item format: ${carts.length}`);

  if (carts.length === 0) {
    console.log('✅  All cart items already use productId — nothing to do');
    await mongoose.disconnect();
    return;
  }

  // Collect all unique product ObjectIds across all affected carts
  const objectIdSet = new Set();
  for (const cart of carts) {
    for (const item of cart.items) {
      if (item.product) objectIdSet.add(item.product.toString());
    }
  }

  const objectIds = [...objectIdSet].map((id) => new mongoose.Types.ObjectId(id));
  console.log(`🔍  Fetching ${objectIds.length} unique product(s) …`);

  const productDocs = await Product.find({ _id: { $in: objectIds } })
    .select('_id productId name thumbnail')
    .lean();

  const productMap = Object.fromEntries(
    productDocs.map((p) => [p._id.toString(), p])
  );

  let updatedCarts = 0;
  let skippedItems = 0;

  for (const cart of carts) {
    const newItems = [];

    for (const item of cart.items) {
      if (!item.product) {
        // Already migrated — keep as-is
        newItems.push(item);
        continue;
      }

      const productDoc = productMap[item.product.toString()];
      if (!productDoc) {
        // Product deleted from DB — drop the orphan cart item
        console.warn(`  ⚠  Product ObjectId ${item.product} not found — removing orphan item from cart ${cart.cartId || cart._id}`);
        skippedItems++;
        continue;
      }

      // Build the new snapshot-based item, drop legacy `product` ObjectId field
      newItems.push({
        productId: productDoc.productId,
        name:      productDoc.name,
        thumbnail: productDoc.thumbnail || null,
        price:     item.price,
        quantity:  item.quantity,
        variant:   item.variant || undefined,
      });
    }

    await Cart.updateOne({ _id: cart._id }, { $set: { items: newItems } });
    updatedCarts++;

    if (updatedCarts % 50 === 0) {
      console.log(`   … ${updatedCarts}/${carts.length} carts updated`);
    }
  }

  console.log(`✅  Migrated ${updatedCarts} cart(s)`);
  if (skippedItems > 0) {
    console.log(`⚠   Removed ${skippedItems} orphan item(s) whose product no longer exists`);
  }

  // Drop the now-obsolete sparse index on items.product if it exists
  try {
    await Cart.collection.dropIndex('items.product_1');
    console.log('🗑   Dropped legacy index items.product_1');
  } catch {
    // Index may not exist — that's fine
  }

  await mongoose.disconnect();
  console.log('🏁  Migration complete');
}

run().catch((err) => {
  console.error('❌  Migration failed:', err.message);
  process.exit(1);
});
