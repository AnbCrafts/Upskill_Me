import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';

const COLLECTION = 'idempotency_keys';
const MAX_TIME_MS = 5000;

function collection() {
  return getDB().collection(COLLECTION);
}

export const idempotencyModel = {
  async findKey(userId, key) {
    return collection().findOne(
      { userId: new ObjectId(userId), key },
      { maxTimeMS: MAX_TIME_MS },
    );
  },

  async saveKey({ userId, key, requestHash, statusCode, body, expiresAt }) {
    try {
      await collection().insertOne(
        {
          userId: new ObjectId(userId),
          key,
          requestHash,
          statusCode,
          body,
          expiresAt,
          createdAt: new Date(),
        },
        { maxTimeMS: MAX_TIME_MS },
      );
    } catch (err) {
      if (err.code !== 11000) {
        throw err;
      }
    }
  },
};
