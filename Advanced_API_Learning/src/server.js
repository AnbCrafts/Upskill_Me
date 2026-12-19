import { env } from './config/env.js';
import { closeDB, connectDB } from './config/db.js';
import { closeRedis, getRedis } from './config/redis.js';
import { closeActivityQueue } from './queues/activity.queue.js';
import { logger } from './utils/logger.js';
import { createApp } from './app.js';

let server;

async function bootstrap() {
  await connectDB();
  getRedis();

  const app = createApp();
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'API server listening');
  });

  server.requestTimeout = 10000;
  server.headersTimeout = 11000;
}

async function shutdown(signal) {
  logger.info({ signal }, 'Shutdown signal received, draining connections');

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await closeActivityQueue();
  await closeRedis();
  await closeDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

bootstrap().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});