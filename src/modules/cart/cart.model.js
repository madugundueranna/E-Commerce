import mongoose from 'mongoose';
import { generateCartId } from '../../utils/idGenerator.js';

const cartItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },   // custom PRD-XXXXXX
    name:      { type: String, required: true },   // snapshot at time of add
    thumbnail: { type: String, default: null },    // snapshot at time of add
    price:     { type: Number, required: true },
    quantity:  { type: Number, required: true, min: 1 },
    variant:   { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    cartId:   { type: String, unique: true, sparse: true },
    user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items:    [cartItemSchema],
    coupon:   { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    tax:      { type: Number, default: 0 },
    total:    { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Generate cartId before first save — collision retried via unique index
cartSchema.pre('save', async function (next) {
  if (!this.cartId) {
    let id;
    let exists = true;
    while (exists) {
      id = generateCartId();
      exists = await mongoose.model('Cart').exists({ cartId: id });
    }
    this.cartId = id;
  }
  next();
});

cartSchema.methods.recalculate = function (coupon = null) {
  this.subtotal = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (coupon) {
    if (coupon.type === 'percentage') {
      const disc = Math.round(this.subtotal * (coupon.value / 100));
      this.discount = coupon.maxDiscount ? Math.min(disc, coupon.maxDiscount) : disc;
    } else {
      this.discount = coupon.value;
    }
  } else {
    this.discount = 0;
    this.coupon = undefined;
  }

  const taxable = Math.max(0, this.subtotal - this.discount);
  this.tax = Math.round(taxable * 0.18); // 18% GST
  this.total = taxable + this.tax;
};

const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
