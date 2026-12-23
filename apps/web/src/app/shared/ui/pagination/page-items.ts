/** A page number, or null for a gap shown as "…". */
export type PageItem = number | null;

/**
 * The pages to list: the first two, the current one and the last two, with a gap wherever pages
 * are left out, e.g. 1 2 … 5 … 9 10. A gap that would hide a single page shows that page
 * instead, since "…" takes the same room: 1 2 3 4 … 9 10.
 */
export function pageItems(current: number, pageCount: number): PageItem[] {
  const shown = [1, 2, current, pageCount - 1, pageCount].filter(
    (page) => page >= 1 && page <= pageCount,
  );
  const pages = [...new Set(shown)].sort((a, b) => a - b);

  return pages.flatMap((page, index): PageItem[] => {
    const hidden = index === 0 ? 0 : page - pages[index - 1] - 1;
    if (hidden === 0) {
      return [page];
    }
    return [hidden === 1 ? page - 1 : null, page];
  });
}
