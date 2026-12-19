import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      requestId: req.id,
    },
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err.name === 'MulterError') {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({
      error: {
        code: err.code || 'UPLOAD_ERROR',
        message: err.message,
        requestId: req.id,
      },
    });
  }

  const isOperational = Boolean(err.isOperational);
  const statusCode = isOperational ? err.statusCode : 500;
  const code = isOperational ? err.code : 'INTERNAL_SERVER_ERROR';

  if (statusCode >= 500) {
    logger.error({ err, requestId: req.id }, 'Unhandled server error');
  } else {
    logger.warn({ err: { code, message: err.message }, requestId: req.id }, 'Request error');
  }

  const payload = {
    error: {
      code,
      message: isOperational || env.NODE_ENV !== 'production' ? err.message : 'Internal server error',
      requestId: req.id,
    },
  };

  if (err.details && isOperational) {
    payload.error.details = err.details;
  }

  res.status(statusCode).json(payload);
}
