/**
 * Recursively strips dangerous HTML/script payloads from string inputs
 * to mitigate XSS without altering legitimate plain-text fields like passwords or code.
 */
function stripHtmlTags(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

const SKIP_KEYS = new Set(['password', 'newPassword', 'currentPassword', 'starter_code', 'code', 'shared_code']);

function sanitizeObject(obj) {
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }
  if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (SKIP_KEYS.has(key)) {
        cleaned[key] = value;
      } else {
        cleaned[key] = sanitizeObject(value);
      }
    }
    return cleaned;
  }
  if (typeof obj === 'string') {
    return stripHtmlTags(obj);
  }
  return obj;
}

module.exports = { stripHtmlTags, sanitizeObject };
