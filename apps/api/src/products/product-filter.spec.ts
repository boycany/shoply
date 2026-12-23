import { buildProductFilter } from './product-filter.js';

describe('buildProductFilter', () => {
  it('matches every product when no category was asked for', () => {
    expect(buildProductFilter(null)).toEqual({});
  });

  it('matches products in any of the given categories', () => {
    expect(buildProductFilter(['c-phone', 'c-smartphone'])).toEqual({
      categoryId: { $in: ['c-phone', 'c-smartphone'] },
    });
  });

  it('matches no product when the category does not exist, instead of dropping the condition', () => {
    expect(buildProductFilter([])).toEqual({ categoryId: { $in: [] } });
  });
});
