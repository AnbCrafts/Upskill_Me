import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { idempotency } from '../middleware/idempotency.js';
import { uploadSingle, validateAndSaveAttachment } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTaskStats,
  listTasks,
  updateTask,
  uploadTaskAttachment,
} from '../controller/task.controller.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from '../validations/task.validation.js';

export const taskRouter = Router();

taskRouter.use(authenticate);

taskRouter.post('/', idempotency, validate({ body: createTaskSchema }), createTask);
taskRouter.get('/', validate({ query: listTasksQuerySchema }), listTasks);
taskRouter.get('/stats', getTaskStats);
taskRouter.get('/:id', validate({ params: taskIdParamSchema }), getTaskById);
taskRouter.patch(
  '/:id',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  updateTask,
);
taskRouter.post(
  '/:id/attachment',
  validate({ params: taskIdParamSchema }),
  uploadSingle,
  validateAndSaveAttachment,
  uploadTaskAttachment,
);
taskRouter.delete('/:id', validate({ params: taskIdParamSchema }), deleteTask);
