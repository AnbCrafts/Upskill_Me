import { randomUUID } from 'node:crypto';

/**
 * Attaches a unique correlation ID to every request and echoes it in X-Request-Id.
 */
export function requestId(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const id = typeof incoming === 'string' && incoming.trim() ? incoming.trim() : randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
}
