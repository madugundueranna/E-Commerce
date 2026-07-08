import 'dotenv/config';
import bcrypt from 'bcrypt';
import connectDB from '../config/db.js';
import User from '../modules/users/user.model.js';

const EMAIL = process.env.ADMIN_EMAIL || 'admin@shopapp.com';
const PASSWORD = 'Password123!';

await connectDB();

const hashed = await bcrypt.hash(PASSWORD, 10);

const admin = await User.findOneAndUpdate(
  { email: EMAIL },
  {
    $set: {
      name: 'Admin User',
      email: EMAIL,
      password: hashed,
      role: 'admin',
      isVerified: true,
      phone: '9999999999',
    },
  },
  { upsert: true, new: true }
);

console.log(`✅ Admin upserted: ${admin.email} | Password: ${PASSWORD}`);
process.exit(0);
