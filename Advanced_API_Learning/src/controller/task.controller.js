import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cacheDel, cacheGet, cacheSet } from '../utils/cache.js';
import { logActivity } from '../queues/activity.queue.js';
import { taskModel } from '../schema/task.schema.js';

const taskCacheKey = (userId, taskId) => `task:${userId}:${taskId}`;
const statsCacheKey = (userId) => `task_stats:${userId}`;

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskModel.create(req.user.id, req.body);
  await cacheDel(statsCacheKey(req.user.id));
  logActivity({ userId: req.user.id, action: 'TASK_CREATED', taskId: task._id });
  res.status(201).json({ data: task });
});

export const listTasks = asyncHandler(async (req, res) => {
  const { items, nextCursor } = await taskModel.findMany(req.user.id, req.query);
  res.status(200).json({ data: items, meta: { nextCursor } });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const key = taskCacheKey(req.user.id, req.params.id);
  const cached = await cacheGet(key);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.status(200).json({ data: cached });
  }

  const task = await taskModel.findById(req.user.id, req.params.id);
  if (!task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  await cacheSet(key, task, 60);
  res.setHeader('X-Cache', 'MISS');
  return res.status(200).json({ data: task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { version, ...updates } = req.body;
  const result = await taskModel.updateById(req.user.id, req.params.id, version, updates);

  if (result.notFound) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }
  if (result.conflict) {
    throw new AppError(
      `Task was modified by another request. Current version is ${result.currentVersion}.`,
      409,
      'VERSION_CONFLICT',
      { currentVersion: result.currentVersion },
    );
  }

  await cacheDel(taskCacheKey(req.user.id, req.params.id), statsCacheKey(req.user.id));
  logActivity({ userId: req.user.id, action: 'TASK_UPDATED', taskId: req.params.id });
  res.status(200).json({ data: result.task });
});

export const uploadTaskAttachment = asyncHandler(async (req, res) => {
  const task = await taskModel.setAttachment(req.user.id, req.params.id, req.uploadedAttachment);
  if (!task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  await cacheDel(taskCacheKey(req.user.id, req.params.id));
  logActivity({ userId: req.user.id, action: 'TASK_ATTACHMENT_ADDED', taskId: req.params.id });
  res.status(200).json({ data: task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const deleted = await taskModel.deleteById(req.user.id, req.params.id);
  if (!deleted) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  await cacheDel(taskCacheKey(req.user.id, req.params.id), statsCacheKey(req.user.id));
  logActivity({ userId: req.user.id, action: 'TASK_DELETED', taskId: req.params.id });
  res.status(204).send();
});

export const getTaskStats = asyncHandler(async (req, res) => {
  const key = statsCacheKey(req.user.id);
  const cached = await cacheGet(key);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.status(200).json({ data: cached });
  }

  const stats = await taskModel.getStats(req.user.id);
  await cacheSet(key, stats, 60);
  res.setHeader('X-Cache', 'MISS');
  return res.status(200).json({ data: stats });
});