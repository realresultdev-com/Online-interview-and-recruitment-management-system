const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');
const { sanitizeObject } = require('../utils/sanitize');

/**
 * Validates req.body, req.query, or req.params using a Zod schema
 * and sanitizes strings against XSS payloads.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    try {
      const sanitized = sanitizeObject(req[source]);
      const parsed = schema.parse(sanitized);
      req[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const formatted = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return next(new ApiError(400, 'Validation failed', formatted));
      }
      next(err);
    }
  };
}

module.exports = validate;
