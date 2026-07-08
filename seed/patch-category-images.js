import 'dotenv/config';
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce';

const CATEGORY_IMAGES = {
  'Electronics':
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop&auto=format&q=80',
  'Mobile Phones':
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=300&fit=crop&auto=format&q=80',
  'Laptops & Computers':
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=300&fit=crop&auto=format&q=80',
  "Men's Clothing":
    'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=400&h=300&fit=crop&auto=format&q=80',
  "Women's Clothing":
    'https://images.unsplash.com/photo-1490481700395-0ba0490b8f32?w=400&h=300&fit=crop&auto=format&q=80',
  "Kids' Clothing":
    'https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=400&h=300&fit=crop&auto=format&q=80',
  'Footwear':
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=300&fit=crop&auto=format&q=80',
  'Home & Kitchen':
    'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format&q=80',
  'Books':
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop&auto=format&q=80',
  'Sports & Fitness':
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=300&fit=crop&auto=format&q=80',
  'Beauty & Personal Care':
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&h=300&fit=crop&auto=format&q=80',
  'Toys & Games':
    'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=300&fit=crop&auto=format&q=80',
  'Grocery & Food':
    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop&auto=format&q=80',
  'Automotive':
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400&h=300&fit=crop&auto=format&q=80',
  'Watches & Accessories':
    'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=400&h=300&fit=crop&auto=format&q=80',
};

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const col = mongoose.connection.collection('categories');
  let updated = 0;

  for (const [name, image] of Object.entries(CATEGORY_IMAGES)) {
    const result = await col.updateOne({ name }, { $set: { image } });
    if (result.matchedCount > 0) {
      console.log(`  ✔ ${name}`);
      updated++;
    } else {
      console.warn(`  ✗ Not found: ${name}`);
    }
  }

  console.log(`\n🎉 Patched ${updated} / ${Object.keys(CATEGORY_IMAGES).length} categories`);
  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
