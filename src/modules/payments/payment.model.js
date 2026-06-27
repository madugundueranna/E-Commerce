import mongoose from 'mongoose';
import { generatePaymentId } from '../../utils/idGenerator.js';
import { PAYMENT_STATUS, PAYMENT_METHOD } from '../../common/Constants.js';

const paymentSchema = new mongoose.Schema(
  {
    paymentId: { type: String, unique: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    method: { type: String, enum: Object.values(PAYMENT_METHOD), required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING },
    refundId: { type: String },
    refundAmount: { type: Number },
    refundStatus: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1 });
paymentSchema.index({ razorpayOrderId: 1 });

paymentSchema.pre('save', function (next) {
  if (!this.paymentId) this.paymentId = generatePaymentId();
  next();
});

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
