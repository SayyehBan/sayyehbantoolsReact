/**
 * Validate a slash-delimited numeric hierarchy path such as "/" or "/1/23/" (ported from HierarchyValidator.cs).
 */
export function isValidHierarchyPath(path: string | null | undefined): boolean {
  if (!path) return false;
  if (path.includes('//')) return false;
  if (path === '/') return true;
  if (!path.startsWith('/') || !path.endsWith('/')) return false;

  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((part) => /^-?\d+$/.test(part));
}

export function validateHierarchyPath(path: string | null | undefined, message?: string): void {
  if (!isValidHierarchyPath(path)) {
    throw new Error(message ?? 'فرمت سلسله مراتب نامعتبر است. باید به صورت / یا /1/ باشد.');
  }
}
