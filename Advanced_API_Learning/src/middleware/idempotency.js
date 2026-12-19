import { createHash } from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { idempotencyModel } from '../schema/idempotency.schema.js';

const TTL_MS = 24 * 60 * 60 * 1000;

function hashPayload(body) {
  return createHash('sha256')
    .update(JSON.stringify(body ?? {}))
    .digest('hex');
}

/**
 * Caches POST responses by (userId, Idempotency-Key) so network retries don't duplicate writes.
 */
export async function idempotency(req, res, next) {
  const key = req.headers['idempotency-key'];
  if (!key) {
    return next();
  }

  if (typeof key !== 'string' || key.trim().length === 0 || key.length > 128) {
    return next(new AppError('Invalid Idempotency-Key header', 400, 'INVALID_IDEMPOTENCY_KEY'));
  }

  const trimmedKey = key.trim();
  const requestHash = hashPayload(req.body);

  try {
    const existing = await idempotencyModel.findKey(req.user.id, trimmedKey);
    if (existing) {
      if (existing.requestHash !== requestHash) {
        return next(
          new AppError(
            'Idempotency-Key was already used with a different request payload',
            409,
            'IDEMPOTENCY_CONFLICT',
          ),
        );
      }
      return res.status(existing.statusCode).json(existing.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        idempotencyModel
          .saveKey({
            userId: req.user.id,
            key: trimmedKey,
            requestHash,
            statusCode: res.statusCode,
            body,
            expiresAt: new Date(Date.now() + TTL_MS),
          })
          .catch(() => {});
      }
      return originalJson(body);
    };

    return next();
  } catch (err) {
    return next(err);
  }
}
