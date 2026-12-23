import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { httpErrorLoggingInterceptor } from './http-error-logging.interceptor';

const PRODUCT_URL = '/api/products/p999';

describe('httpErrorLoggingInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorLoggingInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    // Silenced, so the expected logs do not clutter the test output.
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  /** Sends a GET and collects the errors the caller receives. */
  function get(): unknown[] {
    const received: unknown[] = [];
    http.get(PRODUCT_URL).subscribe({ error: (caught: unknown) => received.push(caught) });
    return received;
  }

  it("warns about a 4xx, with the server's error body", () => {
    get();
    const body = { statusCode: 404, message: 'Product "p999" not found', error: 'Not Found' };

    httpTesting.expectOne(PRODUCT_URL).flush(body, { status: 404, statusText: 'Not Found' });

    expect(warn).toHaveBeenCalledWith(`[HTTP] GET ${PRODUCT_URL} failed: 404`, body);
    expect(error).not.toHaveBeenCalled();
  });

  it('logs a 5xx as an error', () => {
    get();

    httpTesting
      .expectOne(PRODUCT_URL)
      .flush('boom', { status: 500, statusText: 'Internal Server Error' });

    expect(error).toHaveBeenCalledWith(`[HTTP] GET ${PRODUCT_URL} failed: 500`, 'boom');
    expect(warn).not.toHaveBeenCalled();
  });

  it('suggests checking the API when the dev proxy answers 502', () => {
    get();

    // What the dev server's proxy answers when the API is not running: no body.
    httpTesting.expectOne(PRODUCT_URL).flush(null, { status: 502, statusText: 'Bad Gateway' });

    expect(error).toHaveBeenCalledWith(
      `[HTTP] GET ${PRODUCT_URL} failed: 502 (the proxy could not reach the API; is the API running?)`,
      null,
    );
  });

  it('suggests checking the API when the dev proxy times out with 504', () => {
    get();

    httpTesting.expectOne(PRODUCT_URL).flush(null, { status: 504, statusText: 'Gateway Timeout' });

    expect(error).toHaveBeenCalledWith(
      `[HTTP] GET ${PRODUCT_URL} failed: 504 (the proxy timed out waiting for the API; is the API running?)`,
      null,
    );
  });

  it('explains when the server could not be reached', () => {
    get();

    // A network failure: no response at all, which HttpClient reports as status 0.
    httpTesting.expectOne(PRODUCT_URL).error(new ProgressEvent('error'));

    expect(error).toHaveBeenCalledWith(
      `[HTTP] GET ${PRODUCT_URL} failed: could not reach the server (status 0)`,
      expect.any(ProgressEvent),
    );
  });

  it('logs nothing for a successful response', () => {
    http.get(PRODUCT_URL).subscribe();

    httpTesting.expectOne(PRODUCT_URL).flush({});

    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('passes the error on to the caller unchanged', () => {
    const received = get();

    httpTesting.expectOne(PRODUCT_URL).flush(null, { status: 404, statusText: 'Not Found' });

    expect(received).toHaveLength(1);
    expect(received[0]).toBeInstanceOf(HttpErrorResponse);
    expect((received[0] as HttpErrorResponse).status).toBe(404);
  });
});
