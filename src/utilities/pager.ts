export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100, 150, 200] as const;

export type PaginationToken = number | 'ellipsis-start' | 'ellipsis-end';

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
 * Build compact pagination button tokens with at most `maxVisibleButtons` page numbers (default 5).
 * When `totalPages <= maxVisibleButtons`, returns all pages 1..totalPages.
 * When `totalPages > maxVisibleButtons`, inserts ellipsis (`...`) and anchors page 1 and/or `totalPages`.
 */
export function buildPaginationTokens(
  totalPages: number,
  currentPage: number,
  maxVisibleButtons = 5
): PaginationToken[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeMax = Math.max(5, Math.floor(maxVisibleButtons));
  const safePage = Math.min(Math.max(1, Math.floor(currentPage)), safeTotal);

  if (safeTotal <= safeMax) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  // Keep at most `safeMax` numeric buttons total (including 1 and safeTotal).
  const edgeSpan = safeMax - 1; // e.g. 4 pages at start/end + 1 anchor on opposite end = 5 numbers
  if (safePage <= edgeSpan - 1) {
    const startPages = Array.from({ length: edgeSpan }, (_, i) => i + 1);
    return [...startPages, 'ellipsis-end', safeTotal];
  }

  if (safePage >= safeTotal - (edgeSpan - 2)) {
    const tailStart = safeTotal - edgeSpan + 1;
    const endPages = Array.from({ length: edgeSpan }, (_, i) => tailStart + i);
    return [1, 'ellipsis-start', ...endPages];
  }

  const innerCount = Math.max(1, safeMax - 2);
  const half = Math.floor(innerCount / 2);
  const midStart = Math.max(2, safePage - half);
  const midEnd = Math.min(safeTotal - 1, midStart + innerCount - 1);
  const middlePages: number[] = [];
  for (let p = midStart; p <= midEnd; p++) {
    middlePages.push(p);
  }

  return [1, 'ellipsis-start', ...middlePages, 'ellipsis-end', safeTotal];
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
