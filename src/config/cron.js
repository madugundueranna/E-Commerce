import cron from 'node-cron';
import { emailQueue } from '../queues/index.js';
import { EMAIL_JOB_TYPES } from '../common/Constants.js';

let Cart, Coupon, User;

const loadModels = async () => {
  if (!Cart) Cart = (await import('../modules/cart/cart.model.js')).default;
  if (!Coupon) Coupon = (await import('../modules/coupons/coupon.model.js')).default;
  if (!User) User = (await import('../modules/users/user.model.js')).default;
};

export const startCronJobs = () => {
  // Every hour: check abandoned carts (24–25h window prevents repeat emails)
  cron.schedule('0 * * * *', async () => {
    try {
      await loadModels();
      const now = Date.now();
      const from = new Date(now - 25 * 60 * 60 * 1000);
      const to = new Date(now - 24 * 60 * 60 * 1000);
      const abandonedCarts = await Cart.find({
        updatedAt: { $gte: from, $lt: to },
        'items.0': { $exists: true },
      }).populate('user', 'name email');

      for (const cart of abandonedCarts) {
        if (cart.user?.email) {
          emailQueue.add(EMAIL_JOB_TYPES.ABANDONED_CART, {
            email: cart.user.email,
            name: cart.user.name,
          }).catch(() => {});
        }
      }
    } catch {}
  });

  // Daily at midnight: expire coupons
  cron.schedule('0 0 * * *', async () => {
    try {
      await loadModels();
      await Coupon.updateMany(
        { validUntil: { $lt: new Date() }, isActive: true },
        { $set: { isActive: false } }
      );
    } catch {}
  });

  // Every 10 minutes: clean expired OTPs
  cron.schedule('*/10 * * * *', async () => {
    try {
      await loadModels();
      await User.updateMany(
        { 'otp.expiresAt': { $lt: new Date() }, 'otp.code': { $exists: true } },
        { $unset: { otp: '' } }
      );
    } catch {}
  });
};
