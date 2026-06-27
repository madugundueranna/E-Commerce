export const getOffsetPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
});

export const getCursorPagination = (query) => {
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const cursor = query.cursor || null;
  return { limit, cursor };
};
