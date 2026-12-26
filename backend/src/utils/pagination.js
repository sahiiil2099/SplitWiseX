const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Parses page/limit from query params into safe Prisma skip/take values,
// and returns a helper to build a consistent pagination envelope.
function getPagination(query) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (!Number.isInteger(page) || page < 1) page = 1;
  if (!Number.isInteger(limit) || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

function buildMeta({ page, limit }, totalCount) {
  return {
    page,
    limit,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / limit)),
  };
}

module.exports = { getPagination, buildMeta };
