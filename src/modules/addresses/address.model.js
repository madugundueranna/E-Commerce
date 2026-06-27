import mongoose from 'mongoose';
import { generateAddressId } from '../../utils/idGenerator.js';

const addressSchema = new mongoose.Schema(
  {
    addressId: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true },
    country: { type: String, default: 'India' },
    type: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

addressSchema.index({ user: 1 });

addressSchema.pre('save', function (next) {
  if (!this.addressId) this.addressId = generateAddressId();
  next();
});

const Address = mongoose.model('Address', addressSchema);
export default Address;
