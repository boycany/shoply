import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type { Page, Product } from '@shoply/shared-types';

import { ProductsApi } from './products.api';

const EMPTY_PAGE: Page<Product> = { items: [], total: 0, page: 1, pageSize: 20 };

describe('ProductsApi', () => {
  let api: ProductsApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ProductsApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('asks for a page of products with the given parameters', () => {
    let received: Page<Product> | undefined;
    api
      .getProducts({ categoryId: 'c-3c', sort: 'price-asc', page: 2 })
      .subscribe((page) => (received = page));

    httpTesting.expectOne('/api/products?categoryId=c-3c&sort=price-asc&page=2').flush(EMPTY_PAGE);

    expect(received).toEqual(EMPTY_PAGE);
  });

  it('looks up products by their IDs', () => {
    const received = vi.fn();
    api.getProductsByIds(['p003', 'p001']).subscribe(received);

    httpTesting.expectOne('/api/products?ids=p003,p001').flush(EMPTY_PAGE);

    expect(received).toHaveBeenCalledWith([]);
  });

  it('leaves out parameters without a value, instead of sending "undefined"', () => {
    api.getProducts({ q: undefined, page: 1 }).subscribe();

    httpTesting.expectOne('/api/products?page=1').flush(EMPTY_PAGE);
  });

  it('encodes special characters, so "Buds+" is not read as "Buds "', () => {
    api.getProducts({ q: 'Buds+' }).subscribe();

    httpTesting.expectOne('/api/products?q=Buds%2B').flush(EMPTY_PAGE);
  });
});
