import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { closeDB, connectDB, getDB } from '../src/config/db.js';

const app = createApp();
const testEmail = `tasks-test-${Date.now()}@example.com`;
let accessToken;
let testUserId;
let createdTaskId;

beforeAll(async () => {
  await connectDB();

  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Task Tester',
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
  if (testUserId) {
    const db = getDB();
    const uid = new ObjectId(testUserId);
    await Promise.all([
      db.collection('tasks').deleteMany({ userId: uid }),
      db.collection('refresh_tokens').deleteMany({ userId: uid }),
      db.collection('users').deleteOne({ _id: uid }),
    ]);
  }
  await closeDB();
});

describe('Health & Readiness', () => {
  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('GET /ready returns 200 when MongoDB is connected', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ready', db: 'connected' });
  });
});

describe('Tasks CRUD API (Authenticated)', () => {
  it('POST /api/tasks creates a task owned by user (201)', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Learn API testing', description: 'Phase 3 test', status: 'todo' });

    expect(res.status).toBe(201);
    expect(res.body.data._id).toBeTruthy();
    expect(res.body.data.userId).toBe(testUserId);
    expect(res.body.data.version).toBe(1);

    createdTaskId = res.body.data._id;
  });

  it('POST /api/tasks rejects empty title or extra fields (400)', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: '', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/tasks returns paginated list (200)', async () => {
    const res = await request(app)
      .get('/api/tasks?limit=5')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty('nextCursor');
  });

  it('GET /api/tasks/:id returns the created task (200)', async () => {
    const res = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(createdTaskId);
  });

  it('GET /api/tasks/:id rejects malformed ObjectId (400)', async () => {
    const res = await request(app)
      .get('/api/tasks/not-a-valid-id')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/tasks/:id returns 404 for non-existent ObjectId', async () => {
    const res = await request(app)
      .get('/api/tasks/000000000000000000000000')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });

  it('PATCH /api/tasks/:id updates task and increments version (200)', async () => {
    const res = await request(app)
      .patch(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'done', version: 1 });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('done');
    expect(res.body.data.version).toBe(2);
  });

  it('DELETE /api/tasks/:id deletes task (204) and subsequent GET returns 404', async () => {
    const delRes = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(delRes.status).toBe(204);

    const getRes = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(getRes.status).toBe(404);
  });
});
