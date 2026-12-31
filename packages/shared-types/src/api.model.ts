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
        "details": { "sku": "p001-black", "availableStock": 3, "quantityInCart": 2 },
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

/** The codes the API answers with; see docs/api.md for which endpoint uses which. */
export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'PRODUCT_NOT_FOUND'
  | 'CATEGORY_NOT_FOUND'
  | 'CART_ITEM_NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  // For errors without a code of their own, chosen by their status code.
  | 'NOT_FOUND'
  | 'PAYLOAD_TOO_LARGE'
  | 'BAD_REQUEST'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/** The `details` of INSUFFICIENT_STOCK: enough to tell the customer how many more they can add. */
export interface InsufficientStockDetails {
  sku: string;
  availableStock: number;
  quantityInCart: number;
}

export const SORT_OPTIONS = ['relevance', 'price-asc', 'price-desc', 'newest'] as const;

/** 把 SORT_OPTIONS 裡的所有值轉換成 union type */
export type SortOption = (typeof SORT_OPTIONS)[number];

/** The longest keyword `GET /products?q=` accepts; a longer one is answered with a 400. */
export const MAX_QUERY_LENGTH = 100;

/** The most products `GET /products?ids=` looks up at once. */
export const MAX_PRODUCT_IDS = 50;

/** The query of `GET /products`. Anything left out uses the API's default. */
export interface ProductListParams {
  /** At most MAX_QUERY_LENGTH characters. */
  q?: string;
  categoryId?: string;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}
