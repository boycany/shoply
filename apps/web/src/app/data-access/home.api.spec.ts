import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { HomeApi } from './home.api';

describe('HomeApi', () => {
  it('requests the sections of the home page', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const received = vi.fn();

    TestBed.inject(HomeApi).getSections().subscribe(received);
    http.expectOne('/api/home').flush([]);

    expect(received).toHaveBeenCalledWith([]);
    http.verify();
  });
});
