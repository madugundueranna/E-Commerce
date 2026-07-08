import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { generateUserId } from '../../utils/idGenerator.js';
import { ROLES } from '../../common/Constants.js';

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: {
      type: String,
      required: function () { return this.authProvider === 'local'; },
      select: false,
    },
    avatar: { type: String },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, unique: true, sparse: true },
    otp: {
      code: { type: String },
      expiresAt: { type: Date },
    },
    refreshTokens: [{ type: String }],
    defaultAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 });

userSchema.pre('save', async function (next) {
  if (!this.userId) this.userId = generateUserId();
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, parseInt(process.env.BCRYPT_ROUNDS) || 10);
  }
  next();
});

userSchema.methods.comparePassword = function (plain) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(plain, this.password);
};

// Required for a Google-signed-up user to use the rest of the app
// (shipping needs phone + a default address).
userSchema.methods.isProfileComplete = function () {
  return Boolean(this.phone && this.defaultAddress);
};

userSchema.methods.toPublic = function () {
  const obj = this.toObject();
  delete obj._id;
  delete obj.__v;
  delete obj.password;
  delete obj.otp;
  delete obj.refreshTokens;
  obj.profileComplete = this.isProfileComplete();
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
