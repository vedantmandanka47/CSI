export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;

export interface BoundedPagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

/**
 * Normalizes page and limit query parameters into bounded offset/limit values.
 */
export function normalizePagination(
  page?: number | string,
  limit?: number | string,
  defaultLimit: number = DEFAULT_PAGE_SIZE,
  maxLimit: number = MAX_PAGE_SIZE,
): BoundedPagination {
  const parsedPage = typeof page === 'string' ? Number.parseInt(page, 10) : page;
  const parsedLimit = typeof limit === 'string' ? Number.parseInt(limit, 10) : limit;

  const safePage =
    typeof parsedPage === 'number' && Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  const safeLimit =
    typeof parsedLimit === 'number' && Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(Math.floor(parsedLimit), maxLimit)
      : defaultLimit;

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
  };
}
