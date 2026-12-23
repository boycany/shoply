import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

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

  getProducts(params: ProductListParams = {}): Observable<Page<Product>> {
    // HttpClient would send a missing value as the text "undefined", so leave those out.
    const given = Object.entries(params).filter(([, value]) => value !== undefined);
    return this.http.get<Page<Product>>(`${API_BASE}/products`, {
      params: Object.fromEntries(given),
    });
  }
}
