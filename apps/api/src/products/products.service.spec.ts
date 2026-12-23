import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { CategoriesService } from '../categories/categories.service.js';
import { buildCategories } from '../seed/categories.seed.js';
import type { ProductQuery } from './product-query.js';
import { ProductsService } from './products.service.js';
import { ProductEntity } from './schemas/product.schema.js';

describe('ProductsService', () => {
  let service: ProductsService;
  const model = { findById: vi.fn(), aggregate: vi.fn(), countDocuments: vi.fn() };
  const categories = { findAll: vi.fn(), findSelfAndDescendantIds: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getModelToken(ProductEntity.name), useValue: model },
        { provide: CategoriesService, useValue: categories },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('returns null when the product does not exist', async () => {
    model.findById.mockReturnValue({
      lean: () => ({ exec: () => Promise.resolve(null) }),
    });

    await expect(service.findById('p999')).resolves.toBeNull();
    expect(model.findById).toHaveBeenCalledWith('p999');
  });

  describe('findPage', () => {
    const DEFAULTS: ProductQuery = {
      q: null,
      categoryId: null,
      sort: 'relevance',
      page: 1,
      pageSize: 20,
    };

    beforeEach(() => {
      model.aggregate.mockReturnValue({ exec: () => Promise.resolve([{ _id: 'p001' }]) });
      model.countDocuments.mockReturnValue({ exec: () => Promise.resolve(45) });
      categories.findAll.mockResolvedValue(buildCategories());
    });

    /** The stage of the pipeline sent to MongoDB with the given name, e.g. "$skip". */
    function stage(name: string): unknown {
      const pipeline = model.aggregate.mock.calls[0][0] as Record<string, unknown>[];
      return pipeline.find((candidate) => name in candidate)?.[name];
    }

    it('returns the page with the total number of matches', async () => {
      await expect(service.findPage({ ...DEFAULTS, page: 2 })).resolves.toEqual({
        items: [{ _id: 'p001' }],
        total: 45,
        page: 2,
        pageSize: 20,
      });
    });

    it('skips the earlier pages', async () => {
      await service.findPage({ ...DEFAULTS, page: 3, pageSize: 10 });

      expect(stage('$skip')).toBe(20);
      expect(stage('$limit')).toBe(10);
    });

    it('counts with the same filter as the page', async () => {
      categories.findSelfAndDescendantIds.mockResolvedValue(['c-phone', 'c-smartphone']);

      await service.findPage({ ...DEFAULTS, categoryId: 'c-phone', q: 'Nova' });

      expect(stage('$match')).toMatchObject({
        categoryId: { $in: ['c-phone', 'c-smartphone'] },
      });
      expect(model.countDocuments).toHaveBeenCalledWith(stage('$match'));
    });

    it('returns an empty page without asking for products when the category does not exist', async () => {
      categories.findSelfAndDescendantIds.mockResolvedValue([]);

      await expect(service.findPage({ ...DEFAULTS, categoryId: 'c-nothing' })).resolves.toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 20,
      });
      expect(model.aggregate).not.toHaveBeenCalled();
      expect(model.countDocuments).not.toHaveBeenCalled();
    });

    it('sorts a keyword search by score first, then by sales', async () => {
      await service.findPage({ ...DEFAULTS, q: '耳機' });

      expect(stage('$addFields')).toHaveProperty('score');
      // The order of the keys matters: MongoDB sorts by the first one first.
      expect(Object.keys(stage('$sort') as object)).toEqual(['score', 'soldCount', '_id']);
    });

    it.each([
      ['another sort was asked for', { q: '耳機', sort: 'price-asc' } as const],
      ['there is no keyword', { q: null, sort: 'relevance' } as const],
    ])('works out no score when %s', async (_reason, query) => {
      await service.findPage({ ...DEFAULTS, ...query });

      expect(stage('$addFields')).toBeUndefined();
      expect(stage('$sort')).not.toHaveProperty('score');
    });

    it('reads the categories only when there is a keyword', async () => {
      await service.findPage(DEFAULTS);
      expect(categories.findAll).not.toHaveBeenCalled();

      await service.findPage({ ...DEFAULTS, q: '鍋具' });
      expect(categories.findAll).toHaveBeenCalledOnce();
    });
  });
});
