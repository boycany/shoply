import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { localeInterceptor } from './locale.interceptor';

describe('localeInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([localeInterceptor])),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'en' },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('adds the language of the site to API requests, next to their own parameters', () => {
    http.get('/api/products', { params: { q: 'pan' } }).subscribe();

    httpTesting.expectOne('/api/products?q=pan&locale=en').flush({});
  });

  it('leaves other requests alone', () => {
    http.get('https://example.com/data.json').subscribe();

    httpTesting.expectOne('https://example.com/data.json').flush({});
  });
});
