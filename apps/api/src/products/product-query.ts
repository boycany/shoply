import { BadRequestException } from '@nestjs/common';

import {
  MAX_PRODUCT_IDS,
  MAX_QUERY_LENGTH,
  SORT_OPTIONS,
  type SortOption,
} from '@shoply/shared-types';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 60;

/** The query of `GET /products` after parsing: every field has a definite value. */
export interface ProductQuery {
  /** The keyword, trimmed; null when there is none. */
  q: string | null;
  categoryId: string | null;
  /** `relevance` without a keyword means best-selling. */
  sort: SortOption;
  /** Starts at 1. */
  page: number;
  pageSize: number;
}

/**
 * Turns the raw query parameters into a ProductQuery, or throws a 400 when one is invalid.
 * Parameters it does not know (e.g. utm_source added by a marketing tool) are ignored.
 *
 * A plain function for now; stage 5 replaces it with a DTO and ValidationPipe.
 */
export function parseProductQuery(raw: Record<string, unknown>): ProductQuery {
  // Each field is read on its own, so a missing parameter still gets its default, and
  // returning the object literal lets TypeScript check that every field is there.
  return {
    q: parseQ(readString(raw, 'q')),
    categoryId: readString(raw, 'categoryId')?.trim() || null,
    sort: parseSort(readString(raw, 'sort')),
    page: parsePositiveInt('page', readString(raw, 'page'), 1),
    pageSize: parsePositiveInt(
      'pageSize',
      readString(raw, 'pageSize'),
      DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    ),
  };
}

/** Everything that chooses or orders products in its own way, and so contradicts `ids`. */
const LIST_PARAMETERS = ['q', 'categoryId', 'sort', 'page', 'pageSize'];

/**
 * The products asked for by ID: `?ids=p003,p001`. null when `ids` is not given, which makes it
 * an ordinary list (see parseProductQuery).
 */
export function parseProductIds(raw: Record<string, unknown>): string[] | null {
  const value = readString(raw, 'ids');
  if (value === undefined) {
    return null;
  }

  const other = LIST_PARAMETERS.find((name) => readString(raw, name) !== undefined);
  if (other !== undefined) {
    throw new BadRequestException(`"ids" cannot be combined with "${other}".`);
  }
  // A Set also drops what is there twice, and keeps the order.
  const ids = [...new Set(value.split(',').map((id) => id.trim()))].filter((id) => id !== '');
  if (ids.length === 0 || ids.length > MAX_PRODUCT_IDS) {
    throw new BadRequestException(`"ids" must have from 1 to ${MAX_PRODUCT_IDS} IDs.`);
  }
  return ids;
}

/**
 * One parameter as text; undefined when missing or empty. Express turns a parameter given
 * twice (`?page=1&page=2`) into an array, so anything but a string is a 400.
 */
function readString(raw: Record<string, unknown>, name: string): string | undefined {
  const value = raw[name];
  if (value === undefined || value === '') {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new BadRequestException(`"${name}" must be given once, as text.`);
  }
  return value;
}

function parseQ(value: string | undefined): string | null {
  const keyword = value?.trim();
  if (!keyword) {
    return null;
  }
  if (keyword.length > MAX_QUERY_LENGTH) {
    throw new BadRequestException(`"q" must be at most ${MAX_QUERY_LENGTH} characters.`);
  }
  return keyword;
}

/** A type guard: once it returns true, TypeScript treats the value as a SortOption. */
function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value);
}

function parseSort(value: string | undefined): SortOption {
  if (value === undefined) {
    return 'relevance';
  }
  if (!isSortOption(value)) {
    throw new BadRequestException(`"sort" must be one of: ${SORT_OPTIONS.join(', ')}.`);
  }
  return value;
}

/**
 * Digits only: Number() and parseInt() accept far too much (' 2 ', '1e2', '0x10', '2abc').
 * The regex still lets '0' through, hence the range check.
 */
function parsePositiveInt(
  name: string,
  value: string | undefined,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  if (value === undefined) {
    return fallback;
  }
  const number = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(number) || number < 1 || number > max) {
    const range =
      max === Number.MAX_SAFE_INTEGER ? 'a whole number from 1' : `a whole number from 1 to ${max}`;
    throw new BadRequestException(`"${name}" must be ${range}.`);
  }
  return number;
}
