import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const taskIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid task ID format'),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title must be <= 120 chars'),
  description: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done']).optional().default('todo'),
}).strict();

export const updateTaskSchema = z.object({
  version: z.number().int().min(1, 'version is required for optimistic locking'),
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
})
  .strict()
  .refine(
    (data) => data.title !== undefined || data.description !== undefined || data.status !== undefined,
    { message: 'At least one updatable field (title, description, status) must be provided' },
  );

export const listTasksQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().regex(objectIdRegex, 'Invalid cursor ID').optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});
