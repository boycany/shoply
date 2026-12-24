import { HttpErrorResponse } from '@angular/common/http';

import { cartErrorMessage } from './cart-error-message';

describe('cartErrorMessage', () => {
  function apiError(status: number, error: unknown): HttpErrorResponse {
    return new HttpErrorResponse({ status, error });
  }

  function stockError(availableStock: number, quantityInCart: number): HttpErrorResponse {
    const details = { sku: 'a', availableStock, quantityInCart };
    return apiError(409, { code: 'INSUFFICIENT_STOCK', message: 'For developers', details });
  }

  it.each([
    [stockError(3, 2), '庫存只剩 3 件，購物車已有 2 件。'],
    [stockError(3, 0), '庫存只剩 3 件。'],
    [stockError(0, 2), '此規格已售完。'],
    [apiError(404, { code: 'PRODUCT_NOT_FOUND' }), '此商品已下架。'],
    [apiError(404, { code: 'CART_ITEM_NOT_FOUND' }), '這件商品已經不在購物車中。'],
    [apiError(500, null), '購物車暫時無法更新，請稍後再試一次。'],
    // The server could not be reached: the body is a ProgressEvent.
    [apiError(0, new ProgressEvent('error')), '購物車暫時無法更新，請稍後再試一次。'],
    [new Error('Something else'), '購物車暫時無法更新，請稍後再試一次。'],
  ])('explains %s', (error, message) => {
    expect(cartErrorMessage(error)).toBe(message);
  });
});
