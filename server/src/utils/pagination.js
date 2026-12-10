/**
 * Extracts normalized pagination and sorting parameters from Express query strings.
 */
function parsePagination(query = {}, { defaultLimit = 10, maxLimit = 100, allowedSortFields = ['created_at'] } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;

  const sortBy = allowedSortFields.includes(query.sortBy) ? query.sortBy : allowedSortFields[0];
  const sortOrder = String(query.sortOrder || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  return { page, limit, offset, sortBy, sortOrder };
}

function buildPaginationMeta(totalItems, page, limit) {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    totalItems,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = { parsePagination, buildPaginationMeta };
