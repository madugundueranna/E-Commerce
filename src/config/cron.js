import cron from 'node-cron';
import { emailQueue } from '../queues/index.js';
import { EMAIL_JOB_TYPES } from '../common/Constants.js';

let Cart, Coupon, User;

const loadModels = async () => {
  if (!Cart) Cart = (await import('../modules/cart/cart.model.js')).default;
  if (!Coupon) Coupon = (await import('../modules/coupons/coupon.model.js')).default;
  if (!User) User = (await import('../modules/users/user.model.js')).default;
};

const KEEP_ALIVE_URL = process.env.KEEP_ALIVE_URL || 'https://e-commerce-5fh2.onrender.com';

// Wraps a cron job so failures are logged with the job name instead of
// disappearing into a silent catch block.
const job = (name, schedule, task) => {
  cron.schedule(schedule, async () => {
    try {
      await task();
    } catch (err) {
      console.error(`[cron:${name}] failed:`, err.message);
    }
  });
};

export const startCronJobs = () => {
  // Every hour: check abandoned carts (24–25h window prevents repeat emails)
  job('abandoned-cart', '0 * * * *', async () => {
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
        }).catch((err) => console.error('[cron:abandoned-cart] queue add failed:', err.message));
      }
    }
  });

  // Daily at midnight: expire coupons
  job('expire-coupons', '0 0 * * *', async () => {
    await loadModels();
    await Coupon.updateMany(
      { validUntil: { $lt: new Date() }, isActive: true },
      { $set: { isActive: false } }
    );
  });

  // Every 10 minutes: clean expired OTPs
  job('clean-expired-otps', '*/10 * * * *', async () => {
    await loadModels();
    await User.updateMany(
      { 'otp.expiresAt': { $lt: new Date() }, 'otp.code': { $exists: true } },
      { $unset: { otp: '' } }
    );
  });

  // Every 10 seconds: self-ping to keep the Render instance awake
  job('keep-alive', '*/10 * * * * *', async () => {
    const res = await fetch(KEEP_ALIVE_URL);
    if (!res.ok) throw new Error(`ping returned ${res.status}`);
  });

  console.log('⏰ Cron jobs started: abandoned-cart, expire-coupons, clean-expired-otps, keep-alive');
};
