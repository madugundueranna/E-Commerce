import 'dotenv/config';
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI

export const connect = async () => {
  await mongoose.connect(MONGODB_URI);
  console.log(`Connected to MongoDB: ${mongoose.connection.host}`);
};

export const disconnect = async () => {
  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
};

/**
 * Runs `fn` with a DB connection open, guaranteeing disconnect on both
 * success and failure so scripts never leave a dangling connection.
 */
export const runScript = async (fn) => {
  try {
    await connect();
    await fn();
  } catch (err) {
    console.error('Script failed:', err.message);
    console.error(err.stack);
    process.exitCode = 1;
  } finally {
    await disconnect().catch(() => {});
  }
};

export class Summary {
  constructor(label) {
    this.label = label;
    this.processed = 0;
    this.inserted = 0;
    this.updated = 0;
    this.skipped = 0;
    this.failed = 0;
  }

  print() {
    console.log(`\n📊 ${this.label} summary`);
    console.log(`  Processed : ${this.processed}`);
    console.log(`  Inserted  : ${this.inserted}`);
    console.log(`  Updated   : ${this.updated}`);
    console.log(`  Skipped   : ${this.skipped}`);
    console.log(`  Failed    : ${this.failed}`);
  }
}
