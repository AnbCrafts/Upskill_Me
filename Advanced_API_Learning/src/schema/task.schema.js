import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';

const COLLECTION = 'tasks';
const MAX_TIME_MS = 5000;
const TASK_PROJECTION = {
  userId: 1,
  title: 1,
  description: 1,
  status: 1,
  attachment: 1,
  version: 1,
  createdAt: 1,
  updatedAt: 1,
};

function collection() {
  return getDB().collection(COLLECTION);
}

export const taskModel = {
  async create(userId, { title, description, status }) {
    const now = new Date();
    const doc = {
      userId: new ObjectId(userId),
      title,
      description,
      status,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection().insertOne(doc, { maxTimeMS: MAX_TIME_MS });
    return { _id: result.insertedId, ...doc };
  },

  async findMany(userId, { limit, cursor, status }) {
    const filter = { userId: new ObjectId(userId) };
    if (status) filter.status = status;
    if (cursor) filter._id = { $lt: new ObjectId(cursor) };

    const items = await collection()
      .find(filter, { projection: TASK_PROJECTION })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .maxTimeMS(MAX_TIME_MS)
      .toArray();

    const hasNextPage = items.length > limit;
    if (hasNextPage) items.pop();

    const nextCursor = hasNextPage && items.length > 0 ? String(items[items.length - 1]._id) : null;
    return { items, nextCursor };
  },

  async findById(userId, id) {
    return collection().findOne(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      { projection: TASK_PROJECTION, maxTimeMS: MAX_TIME_MS },
    );
  },

  async updateById(userId, id, version, updates) {
    const updated = await collection().findOneAndUpdate(
      { _id: new ObjectId(id), userId: new ObjectId(userId), version },
      {
        $set: { ...updates, updatedAt: new Date() },
        $inc: { version: 1 },
      },
      {
        returnDocument: 'after',
        projection: TASK_PROJECTION,
        maxTimeMS: MAX_TIME_MS,
      },
    );

    if (updated) {
      return { task: updated };
    }

    const existing = await collection().findOne(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      { projection: { version: 1 }, maxTimeMS: MAX_TIME_MS },
    );

    if (!existing) {
      return { notFound: true };
    }

    return { conflict: true, currentVersion: existing.version };
  },

  async setAttachment(userId, id, attachment) {
    return collection().findOneAndUpdate(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      {
        $set: { attachment, updatedAt: new Date() },
        $inc: { version: 1 },
      },
      {
        returnDocument: 'after',
        projection: TASK_PROJECTION,
        maxTimeMS: MAX_TIME_MS,
      },
    );
  },

  async deleteById(userId, id) {
    const result = await collection().deleteOne(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      { maxTimeMS: MAX_TIME_MS },
    );
    return result.deletedCount === 1;
  },

  async getStats(userId) {
    return collection()
      .aggregate(
        [
          { $match: { userId: new ObjectId(userId) } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
          { $project: { _id: 0, status: '$_id', count: 1 } },
          { $sort: { count: -1 } },
        ],
        { maxTimeMS: MAX_TIME_MS },
      )
      .toArray();
  },
};
