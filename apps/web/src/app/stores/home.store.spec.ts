import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import type { HomeSection } from '@shoply/shared-types';

import { HomeApi } from '../data-access/home.api';
import { HomeStore } from './home.store';

const SECTIONS: HomeSection[] = [{ id: 'more', type: 'recommendations', title: '為你推薦' }];

describe('HomeStore', () => {
  const api = { getSections: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: HomeApi, useValue: api }] });
  });

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('is loading until the sections arrive', async () => {
    const answer = new Subject<HomeSection[]>();
    api.getSections.mockReturnValue(answer);
    const store = TestBed.inject(HomeStore);
    TestBed.tick();
    expect(store.homeState()).toBe('loading');

    answer.next(SECTIONS);
    answer.complete();
    await settle();

    expect(store.homeState()).toBe('ready');
    expect(store.sections()).toEqual(SECTIONS);
  });

  it('can load again after an error', async () => {
    api.getSections.mockReturnValueOnce(throwError(() => new Error('Offline')));
    api.getSections.mockReturnValue(of(SECTIONS));
    const store = TestBed.inject(HomeStore);
    await settle();
    expect(store.homeState()).toBe('error');
    expect(store.sections()).toEqual([]);

    store.reload();
    expect(store.homeState()).toBe('loading');
    await settle();

    expect(store.homeState()).toBe('ready');
  });
});
