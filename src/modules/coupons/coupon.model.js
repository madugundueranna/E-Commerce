import mongoose from 'mongoose';
import { generateCouponId } from '../../utils/idGenerator.js';

const couponSchema = new mongoose.Schema(
  {
    couponId: { type: String, unique: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percentage', 'flat'], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0 },
    maxDiscount: { type: Number },
    usageLimit: { type: Number },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 1 },
    usedBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        usedAt: { type: Date, default: Date.now },
        _id: false,
      },
    ],
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    applicableCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  },
  { timestamps: true }
);

couponSchema.pre('save', function (next) {
  if (!this.couponId) this.couponId = generateCouponId();
  next();
});

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
