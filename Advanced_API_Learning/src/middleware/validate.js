import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const errors = {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) errors.params = result.error.flatten().fieldErrors;
      else req.params = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) errors.query = result.error.flatten().fieldErrors;
      else req.query = result.data;
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) errors.body = result.error.flatten().fieldErrors;
      else req.body = result.data;
    }

    if (Object.keys(errors).length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  };
}
