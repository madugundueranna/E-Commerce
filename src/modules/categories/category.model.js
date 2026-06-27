import mongoose from 'mongoose';
import { generateCategoryId } from '../../utils/idGenerator.js';

const categorySchema = new mongoose.Schema(
  {
    categoryId: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String },
    image: { type: String },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ parent: 1 });

categorySchema.pre('save', function (next) {
  if (!this.categoryId) this.categoryId = generateCategoryId();
  next();
});

const Category = mongoose.model('Category', categorySchema);
export default Category;
