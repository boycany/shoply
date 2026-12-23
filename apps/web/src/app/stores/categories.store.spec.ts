import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { Category } from '@shoply/shared-types';

import { CategoriesStore } from './categories.store';

const CATEGORIES_URL = '/api/categories';

const CATEGORIES: Category[] = [
  { id: 'c-a', name: 'A', parentId: null, ancestors: [] },
  { id: 'c-a-1', name: 'A-1', parentId: 'c-a', ancestors: ['c-a'] },
  { id: 'c-b', name: 'B', parentId: null, ancestors: [] },
];

describe('CategoriesStore', () => {
  let store: InstanceType<typeof CategoriesStore>;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(CategoriesStore);
    httpTesting = TestBed.inject(HttpTestingController);

    // The resource sends its request from an effect, which runs on the next change detection.
    TestBed.tick();
  });

  afterEach(() => {
    // Fails the test if any request was sent that the test did not expect.
    httpTesting.verify();
  });

  /**
   * Waits until the resource has settled. It hands the response over through a Promise, so
   * its state changes a microtask after the response arrives; whenStable() waits for that.
   */
  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Answers the pending categories request, then waits for the resource to pick it up. */
  async function respondWith(body: Category[]): Promise<void> {
    httpTesting.expectOne(CATEGORIES_URL).flush(body);
    await settle();
  }

  async function respondWithServerError(): Promise<void> {
    httpTesting
      .expectOne(CATEGORIES_URL)
      .flush(null, { status: 500, statusText: 'Internal Server Error' });
    await settle();
  }

  it('requests the categories exactly once when created', () => {
    const requests = httpTesting.match(CATEGORIES_URL);

    expect(requests).toHaveLength(1);
    expect(requests[0].request.method).toBe('GET');
    requests[0].flush(CATEGORIES);
  });

  it('is loading with empty results until the response arrives', async () => {
    expect(store.isLoading()).toBe(true);
    expect(store.categories()).toEqual([]);
    expect(store.tree()).toEqual([]);

    await respondWith(CATEGORIES);
  });

  it('exposes the list, the tree and the lookup once loaded', async () => {
    await respondWith(CATEGORIES);

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeUndefined();
    expect(store.categories()).toEqual(CATEGORIES);
    expect(store.tree().map((node) => node.id)).toEqual(['c-a', 'c-b']);
    expect(store.tree()[0].children.map((node) => node.id)).toEqual(['c-a-1']);
    expect(store.byId().get('c-a-1')?.name).toBe('A-1');
    expect(store.byId().size).toBe(CATEGORIES.length);
  });

  it('returns empty results instead of throwing when the request fails', async () => {
    await respondWithServerError();

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeDefined();
    // Reading value() of a resource in the error state throws; the store must guard it.
    expect(() => store.categories()).not.toThrow();
    expect(store.categories()).toEqual([]);
    expect(store.tree()).toEqual([]);
    expect(store.byId().size).toBe(0);
  });

  it('recovers after a failure when reloaded', async () => {
    await respondWithServerError();

    store.reload();
    TestBed.tick();
    await respondWith(CATEGORIES);

    expect(store.error()).toBeUndefined();
    expect(store.categories()).toEqual(CATEGORIES);
  });

  describe('load state', () => {
    it('is loading until the response arrives, then ready', async () => {
      expect(store.loadState()).toBe('loading');

      await respondWith(CATEGORIES);

      expect(store.loadState()).toBe('ready');
    });

    it('is error when the request fails', async () => {
      await respondWithServerError();

      expect(store.loadState()).toBe('error');
    });

    it('is loading again while retrying after a failure', async () => {
      await respondWithServerError();

      store.reload();
      TestBed.tick();
      expect(store.loadState()).toBe('loading');

      await respondWith(CATEGORIES);
      expect(store.loadState()).toBe('ready');
    });
  });
});
