import { BadRequestException } from '@nestjs/common';

import { MAX_QUERY_LENGTH, SORT_OPTIONS } from '@shoply/shared-types';

import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  parseProductIds,
  parseProductQuery,
} from './product-query.js';

describe('parseProductQuery', () => {
  it('uses the defaults when no parameter is given', () => {
    expect(parseProductQuery({})).toEqual({
      q: null,
      categoryId: null,
      sort: 'relevance',
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    });
  });

  it('treats an empty parameter (e.g. "?page=") as not given', () => {
    expect(parseProductQuery({ q: '', categoryId: '', sort: '', page: '', pageSize: '' })).toEqual(
      parseProductQuery({}),
    );
  });

  it('ignores parameters it does not know', () => {
    expect(parseProductQuery({ utm_source: 'newsletter', ids: 'p001' })).toEqual(
      parseProductQuery({}),
    );
  });

  describe('q', () => {
    it('trims the keyword', () => {
      expect(parseProductQuery({ q: '  耳機 ' }).q).toBe('耳機');
    });

    it('is null when the keyword is only spaces', () => {
      expect(parseProductQuery({ q: '   ' }).q).toBeNull();
    });

    it(`accepts ${MAX_QUERY_LENGTH} characters and rejects more`, () => {
      expect(parseProductQuery({ q: 'a'.repeat(MAX_QUERY_LENGTH) }).q).toHaveLength(
        MAX_QUERY_LENGTH,
      );
      expect(() => parseProductQuery({ q: 'a'.repeat(MAX_QUERY_LENGTH + 1) })).toThrow(
        BadRequestException,
      );
    });

    it('keeps regex characters as they are; escaping is the search step’s job', () => {
      expect(parseProductQuery({ q: 'Buds+ (限定版)' }).q).toBe('Buds+ (限定版)');
    });
  });

  describe('categoryId', () => {
    it('trims the ID, and treats only spaces as not given', () => {
      expect(parseProductQuery({ categoryId: ' c-3c ' }).categoryId).toBe('c-3c');
      expect(parseProductQuery({ categoryId: '  ' }).categoryId).toBeNull();
    });
  });

  describe('sort', () => {
    it.each(SORT_OPTIONS)('accepts "%s"', (sort) => {
      expect(parseProductQuery({ sort }).sort).toBe(sort);
    });

    it.each(['price', 'PRICE-ASC', 'oldest'])('rejects "%s"', (sort) => {
      expect(() => parseProductQuery({ sort })).toThrow(BadRequestException);
    });
  });

  describe('page', () => {
    it('accepts a positive whole number', () => {
      expect(parseProductQuery({ page: '3' }).page).toBe(3);
    });

    it.each(['0', '-1', '1.5', 'abc', '1e2', '0x10', ' 2 ', '2abc', '99999999999999999999'])(
      'rejects "%s"',
      (page) => {
        expect(() => parseProductQuery({ page })).toThrow(BadRequestException);
      },
    );
  });

  describe('pageSize', () => {
    it(`accepts 1 and ${MAX_PAGE_SIZE}, the edges of the range`, () => {
      expect(parseProductQuery({ pageSize: '1' }).pageSize).toBe(1);
      expect(parseProductQuery({ pageSize: String(MAX_PAGE_SIZE) }).pageSize).toBe(MAX_PAGE_SIZE);
    });

    it.each(['0', String(MAX_PAGE_SIZE + 1), 'abc'])('rejects "%s"', (pageSize) => {
      expect(() => parseProductQuery({ pageSize })).toThrow(BadRequestException);
    });
  });

  it('rejects a parameter given twice, which Express turns into an array', () => {
    expect(() => parseProductQuery({ page: ['1', '2'] })).toThrow(BadRequestException);
    expect(() => parseProductQuery({ q: ['耳機', '喇叭'] })).toThrow(BadRequestException);
  });

  it('says which parameter is wrong', () => {
    expect(() => parseProductQuery({ pageSize: '61' })).toThrow(/"pageSize" must be/);
  });
});

describe('parseProductIds', () => {
  it('is null for an ordinary list', () => {
    expect(parseProductIds({ q: '耳機', page: '2' })).toBeNull();
    expect(parseProductIds({ ids: '' })).toBeNull();
  });

  it('keeps the order, without empty and repeated IDs', () => {
    expect(parseProductIds({ ids: 'p003, p001,,p003', locale: 'en' })).toEqual(['p003', 'p001']);
  });

  it('takes 50 IDs, but not 51', () => {
    const ids = Array.from({ length: 51 }, (_, index) => `p${index}`);

    expect(parseProductIds({ ids: ids.slice(1).join() })).toHaveLength(50);
    expect(() => parseProductIds({ ids: ids.join() })).toThrow(BadRequestException);
  });

  it.each([{ ids: ',' }, { ids: ['p001', 'p002'] }, { ids: { $ne: '' } }])('rejects %j', (raw) => {
    expect(() => parseProductIds(raw)).toThrow(BadRequestException);
  });

  it.each(['q', 'categoryId', 'sort', 'page', 'pageSize'])('cannot be combined with %s', (name) => {
    expect(() => parseProductIds({ ids: 'p001', [name]: '1' })).toThrow(`with "${name}"`);
  });
});
