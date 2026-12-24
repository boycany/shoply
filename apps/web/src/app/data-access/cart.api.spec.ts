import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CartApi } from './cart.api';

describe('CartApi', () => {
  let api: CartApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(CartApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('sends the item to add', () => {
    const item = { productId: 'p001', sku: 'p001-blk-128', quantity: 2 };
    api.addItem(item).subscribe();

    const { request } = httpTesting.expectOne({ method: 'POST', url: '/api/cart/items' });
    expect(request.body).toEqual(item);
  });

  it('sends the new quantity of an item', () => {
    api.updateQuantity('p001-blk-128', 3).subscribe();

    const { request } = httpTesting.expectOne({
      method: 'PATCH',
      url: '/api/cart/items/p001-blk-128',
    });
    expect(request.body).toEqual({ quantity: 3 });
  });

  it('escapes the SKU in the URL', () => {
    api.removeItem('a/b').subscribe();

    httpTesting.expectOne({ method: 'DELETE', url: '/api/cart/items/a%2Fb' });
  });
});
