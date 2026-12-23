import { pageItems } from './page-items';

describe('pageItems', () => {
  /** As users see it, e.g. "1 2 … 5 … 9 10". */
  function shown(current: number, pageCount: number): string {
    return pageItems(current, pageCount)
      .map((item) => item ?? '…')
      .join(' ');
  }

  it.each([
    // The rule itself: the first two, the current page and the last two.
    [5, 10, '1 2 … 5 … 9 10'],
    [6, 10, '1 2 … 6 … 9 10'],
    // The current page is one of the first or last two.
    [1, 10, '1 2 … 9 10'],
    [2, 10, '1 2 … 9 10'],
    [10, 10, '1 2 … 9 10'],
    // Next to them: no gap on that side.
    [3, 10, '1 2 3 … 9 10'],
    [8, 10, '1 2 … 8 9 10'],
    // A gap of a single page shows the page.
    [4, 10, '1 2 3 4 … 9 10'],
    [7, 10, '1 2 … 7 8 9 10'],
    // Few pages: all of them, once each.
    [1, 1, '1'],
    [2, 2, '1 2'],
    [1, 3, '1 2 3'],
    [1, 4, '1 2 3 4'],
    [1, 5, '1 2 3 4 5'],
    [1, 6, '1 2 … 5 6'],
    [3, 6, '1 2 3 4 5 6'],
  ])('page %i of %i: %s', (current, pageCount, expected) => {
    expect(shown(current, pageCount)).toBe(expected);
  });

  it('never leaves out the current page or lists a page twice, whatever the numbers', () => {
    for (let pageCount = 1; pageCount <= 30; pageCount++) {
      for (let current = 1; current <= pageCount; current++) {
        const pages = pageItems(current, pageCount).filter((item) => item !== null);

        expect(pages).toContain(current);
        expect(pages).toEqual([...new Set(pages)].sort((a, b) => a - b));
      }
    }
  });
});
