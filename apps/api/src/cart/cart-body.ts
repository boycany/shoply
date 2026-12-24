import { HttpStatus } from '@nestjs/common';

import {
  MAX_QUANTITY_PER_ADD,
  type AddCartItemRequest,
  type UpdateCartItemRequest,
} from '@shoply/shared-types';

import { ApiException } from '../errors/api-exception.js';

/**
 * Checks the body of `POST /cart/items`, or throws a 400. A plain function for now, like
 * parseProductQuery; stage 5 replaces both.
 *
 * The types matter for safety too: JSON can hold objects, and `{ "sku": { "$ne": null } }` put
 * into a MongoDB filter would match any SKU.
 */
export function parseAddCartItem(body: unknown): AddCartItemRequest {
  const fields = toFields(body);
  return {
    productId: parseText(fields, 'productId'),
    sku: parseText(fields, 'sku'),
    quantity: parseQuantity(fields, MAX_QUANTITY_PER_ADD),
  };
}

/**
 * Checks the body of `PATCH /cart/items/:sku`. There is no upper limit here: adding several times
 * may have brought the quantity above MAX_QUANTITY_PER_ADD, and the stock limits it anyway.
 */
export function parseUpdateCartItem(body: unknown): UpdateCartItemRequest {
  return { quantity: parseQuantity(toFields(body)) };
}

/** Without a JSON body Express leaves the body undefined. */
function toFields(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

function parseText(fields: Record<string, unknown>, name: string): string {
  const value = fields[name];
  if (typeof value !== 'string' || value === '') {
    throw invalid(`"${name}" must be a text that is not empty.`);
  }
  return value;
}

function parseQuantity(fields: Record<string, unknown>, max = Number.MAX_SAFE_INTEGER): number {
  const { quantity } = fields;
  // isSafeInteger also rules out text ("2"), NaN and fractions.
  if (!Number.isSafeInteger(quantity) || Number(quantity) < 1 || Number(quantity) > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? 'from 1' : `from 1 to ${max}`;
    throw invalid(`"quantity" must be a whole number ${range}.`);
  }
  return Number(quantity);
}

function invalid(message: string): ApiException {
  return new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', message);
}
