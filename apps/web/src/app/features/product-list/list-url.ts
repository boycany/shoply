import { MAX_QUERY_LENGTH, SORT_OPTIONS, type SortOption } from '@shoply/shared-types';

/**
 * Transforms for the query parameters of a list page (`?q=&sort=&page=`), bound to inputs by
 * withComponentInputBinding(). Anyone can edit a URL, so anything that makes no sense becomes
 * the default instead of an error. A parameter given twice arrives as an array, and a missing
 * one as undefined.
 */
export function toSortOption(value: unknown): SortOption {
  return SORT_OPTIONS.find((option) => option === value) ?? 'relevance';
}

export function toPageNumber(value: unknown): number {
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

export function toKeyword(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, MAX_QUERY_LENGTH) : '';
}
