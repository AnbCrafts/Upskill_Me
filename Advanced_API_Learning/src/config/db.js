import { MongoClient } from 'mongodb';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let client = null;
let db = null;

/**
 * Connects to MongoDB using a single shared connection pool and ensures indexes.
 */
export async function connectDB() {
  if (db) return db;

  client = new MongoClient(env.MONGODB_URI, {
    family: 4,
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 10000,
  });

  await client.connect();
  db = client.db(env.MONGODB_DB_NAME);

  await db.command({ ping: 1 });
  logger.info({ dbName: env.MONGODB_DB_NAME }, 'Connected to MongoDB');

  await ensureIndexes(db);
  return db;
}

async function ensureIndexes(database) {
  await Promise.all([
    database.collection('tasks').createIndex({ createdAt: -1 }),
    database.collection('tasks').createIndex({ status: 1, _id: -1 }),
    database.collection('tasks').createIndex({ userId: 1, status: 1, _id: -1 }),
    database.collection('users').createIndex({ email: 1 }, { unique: true }),
    database.collection('refresh_tokens').createIndex({ tokenHash: 1 }, { unique: true }),
    database.collection('refresh_tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    database.collection('idempotency_keys').createIndex({ userId: 1, key: 1 }, { unique: true }),
    database.collection('idempotency_keys').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export function getDB() {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
}

export async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    logger.info('MongoDB connection closed');
  }
}
