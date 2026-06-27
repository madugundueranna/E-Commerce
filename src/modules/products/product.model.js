import mongoose from 'mongoose';
import { generateProductId } from '../../utils/idGenerator.js';
import { PRODUCT_STATUS } from '../../common/Constants.js';

const productSchema = new mongoose.Schema(
  {
    productId: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    brand: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    discount: {
      type: { type: String, enum: ['percentage', 'flat'] },
      value: { type: Number, min: 0 },
    },
    images: [{ url: String, publicId: String }],
    thumbnail: { type: String },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    sku: { type: String, unique: true, sparse: true },
    variants: [{ name: String, options: [String] }],
    specifications: [{ key: String, value: String }],
    tags: [{ type: String, lowercase: true }],
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    status: { type: String, enum: Object.values(PRODUCT_STATUS), default: PRODUCT_STATUS.DRAFT },
  },
  { timestamps: true }
);

productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ status: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

productSchema.pre('save', function (next) {
  if (!this.productId) this.productId = generateProductId();
  if (this.images.length && !this.thumbnail) this.thumbnail = this.images[0].url;
  next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;
