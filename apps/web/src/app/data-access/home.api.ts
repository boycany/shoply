import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import type { HomeSection } from '@shoply/shared-types';

import { API_BASE } from './api-base';

@Injectable({
  providedIn: 'root',
})
export class HomeApi {
  private readonly http = inject(HttpClient);

  /** The sections of the home page, in the order to show them. */
  getSections(): Observable<HomeSection[]> {
    return this.http.get<HomeSection[]>(`${API_BASE}/home`);
  }
}
