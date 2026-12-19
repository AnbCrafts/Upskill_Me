import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { closeDB, connectDB, getDB } from '../src/config/db.js';

const app = createApp();
const stamp = Date.now();
const userA = { name: 'Alice', email: `alice-${stamp}@example.com`, password: 'AlicePassword123!' };
const userB = { name: 'Bob', email: `bob-${stamp}@example.com`, password: 'BobPassword123!' };

let userAId;
let userBId;
let tokenA;
let tokenB;
let aliceTaskId;
let aliceCookies;

beforeAll(async () => {
  await connectDB();

  const regA = await request(app).post('/api/auth/register').send(userA);
  userAId = regA.body.data._id;
  const regB = await request(app).post('/api/auth/register').send(userB);
  userBId = regB.body.data._id;

  const loginA = await request(app)
    .post('/api/auth/login')
    .send({ email: userA.email, password: userA.password });
  tokenA = loginA.body.data.accessToken;
  aliceCookies = loginA.headers['set-cookie'];

  const loginB = await request(app)
    .post('/api/auth/login')
    .send({ email: userB.email, password: userB.password });
  tokenB = loginB.body.data.accessToken;

  const taskRes = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ title: 'Alice secret task' });
  aliceTaskId = taskRes.body.data._id;
});

afterAll(async () => {
  const db = getDB();
  const ids = [userAId, userBId].filter(Boolean).map((id) => new ObjectId(id));
  if (ids.length > 0) {
    await Promise.all([
      db.collection('tasks').deleteMany({ userId: { $in: ids } }),
      db.collection('refresh_tokens').deleteMany({ userId: { $in: ids } }),
      db.collection('users').deleteMany({ _id: { $in: ids } }),
    ]);
  }
  await closeDB();
});

describe('Security & Attack Defense', () => {
  it('blocks unauthenticated access to /api/tasks (401)', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('blocks tampered JWT access token (401)', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer invalid.tampered.jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('blocks NoSQL operator injection on login (400)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks mass assignment of role=admin on register (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: `hacker-${stamp}@example.com`,
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('prevents IDOR: User B cannot read, update, or delete User A task (404)', async () => {
    const getRes = await request(app)
      .get(`/api/tasks/${aliceTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.status).toBe(404);

    const patchRes = await request(app)
      .patch(`/api/tasks/${aliceTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'done', version: 1 });
    expect(patchRes.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/tasks/${aliceTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delRes.status).toBe(404);
  });

  it('rotates refresh token and revokes session on token reuse attack (401)', async () => {
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', aliceCookies);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    // Replay the OLD refresh cookie -> reuse detection should trigger 401
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', aliceCookies);

    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error.code).toBe('TOKEN_REUSE_DETECTED');
  });
});
