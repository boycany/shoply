import { HttpStatus } from '@nestjs/common';

import { MAX_QUANTITY_PER_ADD, type AddCartItemRequest } from '@shoply/shared-types';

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

function parseQuantity(fields: Record<string, unknown>, max: number): number {
  const { quantity } = fields;
  // isSafeInteger also rules out text ("2"), NaN and fractions.
  if (!Number.isSafeInteger(quantity) || Number(quantity) < 1 || Number(quantity) > max) {
    throw invalid(`"quantity" must be a whole number from 1 to ${max}.`);
  }
  return Number(quantity);
}

function invalid(message: string): ApiException {
  return new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', message);
}
