import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import type { Page, Product, ProductListParams } from '@shoply/shared-types';

import { API_BASE } from './api-base';

@Injectable({
  providedIn: 'root',
})
export class ProductsApi {
  private readonly http = inject(HttpClient);

  getProduct(id: string): Observable<Product> {
    return this.http.get<Product>(`${API_BASE}/products/${encodeURIComponent(id)}`);
  }

  /** These products, in this order; those that are no longer in the shop are left out. */
  getProductsByIds(ids: readonly string[]): Observable<Product[]> {
    return this.http
      .get<Page<Product>>(`${API_BASE}/products`, { params: { ids: ids.join(',') } })
      .pipe(map(({ items }) => items));
  }

  getProducts(params: ProductListParams = {}): Observable<Page<Product>> {
    // HttpClient would send a missing value as the text "undefined", so leave those out.
    const given = Object.entries(params).filter(([, value]) => value !== undefined);
    return this.http.get<Page<Product>>(`${API_BASE}/products`, {
      params: Object.fromEntries(given),
    });
  }
}
