import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';

const COLLECTION = 'refresh_tokens';
const MAX_TIME_MS = 5000;

function collection() {
  return getDB().collection(COLLECTION);
}

export const refreshTokenModel = {
  async create({ userId, tokenHash, expiresAt }) {
    const doc = {
      userId: new ObjectId(userId),
      tokenHash,
      revoked: false,
      expiresAt,
      createdAt: new Date(),
    };
    await collection().insertOne(doc, { maxTimeMS: MAX_TIME_MS });
    return doc;
  },

  async findByTokenHash(tokenHash) {
    return collection().findOne({ tokenHash }, { maxTimeMS: MAX_TIME_MS });
  },

  async revokeById(id) {
    await collection().updateOne(
      { _id: new ObjectId(id) },
      { $set: { revoked: true, revokedAt: new Date() } },
      { maxTimeMS: MAX_TIME_MS },
    );
  },

  async revokeAllForUser(userId) {
    await collection().updateMany(
      { userId: new ObjectId(userId), revoked: false },
      { $set: { revoked: true, revokedAt: new Date() } },
      { maxTimeMS: MAX_TIME_MS },
    );
  },
};
