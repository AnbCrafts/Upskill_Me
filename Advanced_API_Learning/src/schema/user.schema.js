import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const COLLECTION = 'users';
const MAX_TIME_MS = 5000;

function collection() {
  return getDB().collection(COLLECTION);
}

export const userModel = {
  async create({ name, email, passwordHash }) {
    const now = new Date();
    const doc = {
      name,
      email,
      passwordHash,
      role: 'user',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const result = await collection().insertOne(doc, { maxTimeMS: MAX_TIME_MS });
      return {
        _id: result.insertedId,
        name: doc.name,
        email: doc.email,
        role: doc.role,
        createdAt: doc.createdAt,
      };
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Email is already registered', 409, 'EMAIL_EXISTS');
      }
      throw err;
    }
  },

  async findByEmail(email) {
    return collection().findOne({ email }, { maxTimeMS: MAX_TIME_MS });
  },

  async findById(id) {
    return collection().findOne(
      { _id: new ObjectId(id) },
      { projection: { passwordHash: 0 }, maxTimeMS: MAX_TIME_MS },
    );
  },
};
