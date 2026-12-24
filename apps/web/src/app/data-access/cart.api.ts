import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import type { AddCartItemRequest, Cart, UpdateCartItemRequest } from '@shoply/shared-types';

import { API_BASE } from './api-base';

/**
 * The cart of this browser. The API knows it by an httpOnly cookie, which the browser sends by
 * itself. Every change answers with the whole cart as it is afterwards.
 */
@Injectable({ providedIn: 'root' })
export class CartApi {
  private readonly http = inject(HttpClient);

  getCart(): Observable<Cart> {
    return this.http.get<Cart>(`${API_BASE}/cart`);
  }

  addItem(request: AddCartItemRequest): Observable<Cart> {
    return this.http.post<Cart>(`${API_BASE}/cart/items`, request);
  }

  updateQuantity(sku: string, quantity: number): Observable<Cart> {
    const request: UpdateCartItemRequest = { quantity };
    return this.http.patch<Cart>(itemUrl(sku), request);
  }

  removeItem(sku: string): Observable<Cart> {
    return this.http.delete<Cart>(itemUrl(sku));
  }
}

function itemUrl(sku: string): string {
  return `${API_BASE}/cart/items/${encodeURIComponent(sku)}`;
}
