import { HttpErrorResponse } from '@angular/common/http';

import type { ErrorCode, ErrorResponse, InsufficientStockDetails } from '@shoply/shared-types';

/**
 * What to tell the user when changing the cart failed. Goes by the error code, never by the
 * message: that is written for developers and may be reworded.
 */
export function cartErrorMessage(error: unknown): string {
  const body = error instanceof HttpErrorResponse ? (error.error as ErrorResponse | null) : null;

  switch (body?.code as ErrorCode | undefined) {
    case 'INSUFFICIENT_STOCK':
      return insufficientStockMessage(body?.details as unknown as InsufficientStockDetails);
    case 'PRODUCT_NOT_FOUND':
      return $localize`:@@cart.errorDiscontinued:此商品已下架。`;
    case 'CART_ITEM_NOT_FOUND':
      return $localize`:@@cart.errorItemGone:這件商品已經不在購物車中。`;
    default:
      return $localize`:@@cart.errorUnknown:購物車暫時無法更新，請稍後再試一次。`;
  }
}

function insufficientStockMessage({
  availableStock,
  quantityInCart,
}: InsufficientStockDetails): string {
  if (availableStock === 0) {
    return $localize`:@@cart.errorSoldOut:此規格已售完。`;
  }
  return quantityInCart === 0
    ? $localize`:@@cart.errorStock:庫存只剩 ${availableStock}:stock: 件。`
    : $localize`:@@cart.errorStockInCart:庫存只剩 ${availableStock}:stock: 件，購物車已有 ${quantityInCart}:inCart: 件。`;
}
