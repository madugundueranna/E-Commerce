import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import redis from './config/redis.js';
import { startEmailWorker } from './queues/email.queue.js';
import { startNotificationWorker } from './queues/notification.queue.js';
import { startCronJobs } from './config/cron.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await redis.connect().catch(() => {});
  startEmailWorker();
  startNotificationWorker();
  startCronJobs();
  app.listen(PORT, () => console.log(`Server running on port ${PORT} [${process.env.NODE_ENV}]`));
};

start();
