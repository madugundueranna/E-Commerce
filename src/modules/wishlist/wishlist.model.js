import mongoose from 'mongoose';
import { generateWishlistId } from '../../utils/idGenerator.js';

const wishlistSchema = new mongoose.Schema(
  {
    wishlistId: { type: String, unique: true, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: true }
);

wishlistSchema.index({ user: 1, product: 1 }, { unique: true });

// Generate wishlistId before first save
wishlistSchema.pre('save', async function (next) {
  if (this.isNew && !this.wishlistId) {
    let id;
    let exists = true;
    while (exists) {
      id = generateWishlistId();
      exists = await mongoose.model('Wishlist').exists({ wishlistId: id });
    }
    this.wishlistId = id;
  }
  next();
});

const Wishlist = mongoose.model('Wishlist', wishlistSchema);
export default Wishlist;
