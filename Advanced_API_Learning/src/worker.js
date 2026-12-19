import { Worker } from 'bullmq';
import { ObjectId } from 'mongodb';
import { closeDB, connectDB, getDB } from './config/db.js';
import { closeRedis, getRedis } from './config/redis.js';
import { logger } from './utils/logger.js';

async function startWorker() {
  await connectDB();
  const connection = getRedis();

  if (!connection) {
    logger.error('REDIS_URL is required to run the background worker.');
    process.exit(1);
  }

  const worker = new Worker(
    'user-activities',
    async (job) => {
      const { userId, action, taskId, meta, occurredAt } = job.data;
      await getDB().collection('user_activities').insertOne({
        userId: new ObjectId(userId),
        taskId: new ObjectId(taskId),
        action,
        meta,
        occurredAt: new Date(occurredAt),
      });
    },
    { connection, concurrency: 10 },
  );

  worker.on('completed', (job) => logger.debug({ jobId: job.id }, 'Activity logged'));
  worker.on('failed', (job, err) => logger.error({ jobId: job?.id, err }, 'Activity job failed'));

  logger.info('BullMQ activity worker running');

  const shutdown = async () => {
    await worker.close();
    await closeRedis();
    await closeDB();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startWorker().catch((err) => {
  logger.fatal({ err }, 'Worker failed to start');
  process.exit(1);
});