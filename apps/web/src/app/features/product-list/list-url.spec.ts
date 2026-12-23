import { SORT_OPTIONS } from '@shoply/shared-types';

import { MAX_KEYWORD_LENGTH, toKeyword, toPageNumber, toSortOption } from './list-url';

describe('list URL parameters', () => {
  it.each(SORT_OPTIONS)('accepts the sort "%s"', (sort) => {
    expect(toSortOption(sort)).toBe(sort);
  });

  it.each([undefined, '', 'price', ['newest', 'price-asc']])(
    'falls back to relevance for %j',
    (value) => {
      expect(toSortOption(value)).toBe('relevance');
    },
  );

  it('accepts a positive whole number as the page', () => {
    expect(toPageNumber('3')).toBe(3);
  });

  it.each([undefined, '', '0', '-1', '1.5', 'abc', '99999999999999999999', ['1', '2']])(
    'falls back to the first page for %j',
    (value) => {
      expect(toPageNumber(value)).toBe(1);
    },
  );

  it('trims the keyword, and is empty when it is missing or given twice', () => {
    expect(toKeyword('  耳機 ')).toBe('耳機');
    expect(toKeyword(undefined)).toBe('');
    expect(toKeyword(['耳機', '喇叭'])).toBe('');
  });

  it('cuts a keyword that is too long for the API', () => {
    expect(toKeyword('a'.repeat(MAX_KEYWORD_LENGTH + 1))).toHaveLength(MAX_KEYWORD_LENGTH);
  });
});
