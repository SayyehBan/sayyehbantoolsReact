export interface PagerResult {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  startPage: number;
  endPage: number;
  startIndex: number;
  endIndex: number;
  pages: number[];
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/**
 * Compute pagination metadata and page window (ported from Pager.cs & PagingExtensions.cs).
 */
export function createPager(
  totalItems: number,
  currentPage = 1,
  pageSize = 10,
  maxPages = 5
): PagerResult {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  let startPage: number;
  let endPage: number;
  if (totalPages <= maxPages) {
    startPage = 1;
    endPage = totalPages;
  } else {
    const before = Math.floor(maxPages / 2);
    const after = Math.ceil(maxPages / 2) - 1;
    if (safePage <= before) {
      startPage = 1;
      endPage = maxPages;
    } else if (safePage + after >= totalPages) {
      startPage = totalPages - maxPages + 1;
      endPage = totalPages;
    } else {
      startPage = safePage - before;
      endPage = safePage + after;
    }
  }

  const startIndex = (safePage - 1) * safeSize;
  const endIndex = Math.min(startIndex + safeSize - 1, Math.max(0, totalItems - 1));
  const pages: number[] = [];
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return {
    totalItems,
    currentPage: safePage,
    pageSize: safeSize,
    totalPages,
    startPage,
    endPage,
    startIndex,
    endIndex,
    pages,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
  };
}

export function paginateArray<T>(items: readonly T[], page = 1, pageSize = 10) {
  const pager = createPager(items.length, page, pageSize);
  const data = items.slice(pager.startIndex, pager.startIndex + pager.pageSize);
  return { ...pager, data };
}
