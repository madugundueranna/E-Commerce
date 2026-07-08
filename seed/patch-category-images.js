import mongoose from 'mongoose';
import { runScript, Summary } from './db.js';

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

const isValidEntry = (name, image) =>
  typeof name === 'string' && name.trim().length > 0 &&
  typeof image === 'string' && /^https?:\/\//.test(image);

async function patchCategoryImages() {
  const col = mongoose.connection.collection('categories');
  const summary = new Summary('Category image patch');

  const entries = Object.entries(CATEGORY_IMAGES);
  const ops = [];

  for (const [name, image] of entries) {
    summary.processed++;

    if (!isValidEntry(name, image)) {
      console.warn(`  ⚠ Skipping invalid entry: ${name}`);
      summary.failed++;
      continue;
    }

    // Update-only upsert: matches by name, sets image only — leaves every
    // other field (slug, description, parent, isActive, ...) untouched.
    ops.push({
      updateOne: {
        filter: { name },
        update: { $set: { image, updatedAt: new Date() } },
        upsert: false,
      },
    });
  }

  if (ops.length === 0) {
    console.log('Nothing to patch.');
    summary.print();
    return;
  }

  const result = await col.bulkWrite(ops, { ordered: false });
  summary.updated = result.modifiedCount;

  // matchedCount includes docs that matched but had identical image (0 modified) — treat as skipped
  summary.skipped = result.matchedCount - result.modifiedCount;
  summary.failed += ops.length - result.matchedCount;

  const matchedNames = new Set();
  if (result.matchedCount > 0) {
    const cursor = col.find(
      { name: { $in: entries.map(([name]) => name) } },
      { projection: { name: 1 } }
    );
    for await (const doc of cursor) matchedNames.add(doc.name);
  }
  for (const [name] of entries) {
    if (!matchedNames.has(name)) console.warn(`  ✗ Not found: ${name}`);
  }

  console.log(`\n🎉 Patched ${summary.updated} / ${entries.length} categories`);
  summary.print();
}

runScript(patchCategoryImages);
