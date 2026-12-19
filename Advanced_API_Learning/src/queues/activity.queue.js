import { Queue } from 'bullmq';
import { getRedis } from '../config/redis.js';
import { logger } from '../utils/logger.js';

let queue = null;

function getQueue() {
  const connection = getRedis();
  if (!connection) return null;
  if (!queue) {
    queue = new Queue('user-activities', { connection });
  }
  return queue;
}

export async function logActivity({ userId, action, taskId, meta = {} }) {
  const q = getQueue();
  if (!q) return;

  try {
    await q.add(
      'record',
      { userId, action, taskId: String(taskId), meta, occurredAt: new Date().toISOString() },
      { attempts: 3, backoff: { type: 'exponential', delay: 500 }, removeOnComplete: 1000 },
    );
  } catch (err) {
    logger.warn({ err, action }, 'Failed to enqueue activity log');
  }
}

export async function closeActivityQueue() {
  if (queue) {
    await queue.close();
    queue = null;
  }
}