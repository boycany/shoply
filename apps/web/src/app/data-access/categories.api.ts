import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import type { Category } from '@shoply/shared-types';

import { API_BASE } from './api-base';

@Injectable({
  providedIn: 'root',
})
export class CategoriesApi {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${API_BASE}/categories`);
  }

  getCategory(id: string): Observable<Category> {
    return this.http.get<Category>(`${API_BASE}/categories/${encodeURIComponent(id)}`);
  }
}
