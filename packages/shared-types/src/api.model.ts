export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * For example:
    {
        "statusCode": 409,
        "code": "INSUFFICIENT_STOCK",
        "message": "Insufficient stock",
        "details": { "sku": "p001-black", "available": 3 },
        "requestId": "a1b2c3"
    }
 */
export interface ErrorResponse {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId: string;
}

export const SORT_OPTIONS = ['relevance', 'price-asc', 'price-desc', 'newest'] as const;

/** 把 SORT_OPTIONS 裡的所有值轉換成 union type */
export type SortOption = (typeof SORT_OPTIONS)[number];

/** The longest keyword `GET /products?q=` accepts; a longer one is answered with a 400. */
export const MAX_QUERY_LENGTH = 100;

/** The query of `GET /products`. Anything left out uses the API's default. */
export interface ProductListParams {
  /** At most MAX_QUERY_LENGTH characters. */
  q?: string;
  categoryId?: string;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}
