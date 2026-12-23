import { buildProductFilter } from './product-filter.js';

describe('buildProductFilter', () => {
  it('matches every product when neither a category nor a keyword was asked for', () => {
    expect(buildProductFilter({ categoryIds: null, terms: [] })).toEqual({});
  });

  it('matches products in any of the given categories', () => {
    expect(buildProductFilter({ categoryIds: ['c-phone', 'c-smartphone'], terms: [] })).toEqual({
      categoryId: { $in: ['c-phone', 'c-smartphone'] },
    });
  });

  it('matches no product when the category does not exist, instead of dropping the condition', () => {
    expect(buildProductFilter({ categoryIds: [], terms: [] })).toEqual({
      categoryId: { $in: [] },
    });
  });

  it('looks for a word in the name, brand, category and description, in every language', () => {
    const pattern = /耳機/i;

    expect(
      buildProductFilter({ categoryIds: null, terms: [{ pattern, categoryIds: ['c-earphone'] }] }),
    ).toEqual({
      $and: [
        {
          $or: [
            { 'name.zh-Hant': pattern },
            { 'name.en': pattern },
            { brand: pattern },
            { categoryId: { $in: ['c-earphone'] } },
            { 'description.zh-Hant': pattern },
            { 'description.en': pattern },
          ],
        },
      ],
    });
  });

  it('requires every word, and keeps the category filter next to them', () => {
    const filter = buildProductFilter({
      categoryIds: ['c-earphone'],
      terms: [
        { pattern: /Nova/i, categoryIds: [] },
        { pattern: /降噪/i, categoryIds: [] },
      ],
    });

    expect(filter.categoryId).toEqual({ $in: ['c-earphone'] });
    expect(filter.$and).toHaveLength(2);
  });
});
