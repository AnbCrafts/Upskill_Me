import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { closeDB, connectDB, getDB } from '../src/config/db.js';

const app = createApp();
const testEmail = `reliability-${Date.now()}@example.com`;
let accessToken;
let testUserId;
let uploadedFilename;

beforeAll(async () => {
  await connectDB();

  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Reliability Tester',
    email: testEmail,
    password: 'StrongPassword123!',
  });
  testUserId = regRes.body.data._id;

  const loginRes = await request(app).post('/api/auth/login').send({
    email: testEmail,
    password: 'StrongPassword123!',
  });
  accessToken = loginRes.body.data.accessToken;
});

afterAll(async () => {
  if (uploadedFilename) {
    await unlink(path.resolve(process.cwd(), 'uploads', uploadedFilename)).catch(() => {});
  }
  if (testUserId) {
    const db = getDB();
    const uid = new ObjectId(testUserId);
    await Promise.all([
      db.collection('tasks').deleteMany({ userId: uid }),
      db.collection('idempotency_keys').deleteMany({ userId: uid }),
      db.collection('refresh_tokens').deleteMany({ userId: uid }),
      db.collection('users').deleteOne({ _id: uid }),
    ]);
  }
  await closeDB();
});

describe('Phase 4: Reliability, Concurrency & Secure Upload', () => {
  it('detects concurrent edit race via optimistic locking (one 200, one 409)', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Concurrent Task' });

    const taskId = createRes.body.data._id;

    const [res1, res2] = await Promise.all([
      request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'in_progress', version: 1 }),
      request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'done', version: 1 }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const conflictRes = res1.status === 409 ? res1 : res2;
    expect(conflictRes.body.error.code).toBe('VERSION_CONFLICT');
    expect(conflictRes.body.error.details.currentVersion).toBe(2);
  });

  it('prevents duplicate POST writes using Idempotency-Key and rejects mismatched payloads', async () => {
    const key = randomUUID();
    const payload = { title: 'Idempotent Payment Task' };

    const first = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', key)
      .send(payload);
    expect(first.status).toBe(201);

    // Wait briefly for async key persistence
    await new Promise((r) => setTimeout(r, 150));

    const retry = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', key)
      .send(payload);
    expect(retry.status).toBe(201);
    expect(retry.body.data._id).toBe(first.body.data._id);

    const conflict = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', key)
      .send({ title: 'Different Payload' });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
  });

  it('rejects spoofed PNG file (magic bytes check) and accepts valid PNG', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Attachment Task' });
    const taskId = createRes.body.data._id;

    // Spoofed file: .png extension, but plain text content
    const fakeRes = await request(app)
      .post(`/api/tasks/${taskId}/attachment`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('console.log("evil")'), 'evil.png');

    expect(fakeRes.status).toBe(400);
    expect(fakeRes.body.error.code).toBe('INVALID_FILE_TYPE');

    // Valid PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const okRes = await request(app)
      .post(`/api/tasks/${taskId}/attachment`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', validPng, '../../traversal.png');

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.attachment.mimeType).toBe('image/png');
    expect(okRes.body.data.attachment.filename).toMatch(/^[0-9a-f-]+\.png$/);

    uploadedFilename = okRes.body.data.attachment.filename;
  });
});
