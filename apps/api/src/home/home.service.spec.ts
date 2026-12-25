import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { ProductsService, type LeanProduct } from '../products/products.service.js';
import { text } from '../seed/seed-text.js';
import { HomeService } from './home.service.js';
import { HomePageEntity, type HomeSectionEntity } from './schemas/home-page.schema.js';

const title = text('標題', 'Title');
const link = {
  label: text('看更多', 'More'),
  target: 'category' as const,
  targetId: 'c-3c',
};
const picture = { title, text: text('內文', 'Text'), imageUrl: 'https://example.com/1.jpg', link };

function product(id: string): LeanProduct {
  return {
    _id: id,
    name: text('商品', 'Product'),
    brand: 'Nova',
    promoText: null,
    description: title,
    highlights: [],
    images: [],
    categoryId: 'c-3c',
    price: 100,
    originalPrice: null,
    tags: [],
    variants: [],
    rating: 5,
    reviewCount: 1,
    soldCount: 1,
    createdAt: new Date('2026-12-01T00:00:00Z'),
  };
}

describe('HomeService', () => {
  let service: HomeService;
  const model = { findById: vi.fn() };
  const products = { findTop: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: getModelToken(HomePageEntity.name), useValue: model },
        { provide: ProductsService, useValue: products },
      ],
    }).compile();
    service = module.get(HomeService);
  });

  function store(...sections: HomeSectionEntity[]): void {
    const page = { _id: 'home', sections };
    model.findById.mockReturnValue({ lean: () => ({ exec: () => Promise.resolve(page) }) });
  }

  function row(id: string, sort: 'relevance' | 'newest'): HomeSectionEntity {
    return { _id: id, type: 'product-row', title, sort, categoryId: null, limit: 4 };
  }

  it('returns each type in the API shape, in the language of the request', async () => {
    store(
      { _id: 'top', type: 'carousel', slides: [{ _id: 'one', ...picture }] },
      { _id: 'promo', type: 'promo', ...picture },
      { _id: 'recent', type: 'recently-viewed', title },
      { _id: 'more', type: 'recommendations', title },
    );

    const content = {
      title: 'Title',
      text: 'Text',
      imageUrl: 'https://example.com/1.jpg',
      link: { label: 'More', target: 'category', targetId: 'c-3c' },
    };
    await expect(service.getSections('en')).resolves.toEqual([
      { id: 'top', type: 'carousel', slides: [{ id: 'one', ...content }] },
      { id: 'promo', type: 'promo', ...content },
      { id: 'recent', type: 'recently-viewed', title: 'Title' },
      { id: 'more', type: 'recommendations', title: 'Title' },
    ]);
    expect(products.findTop).not.toHaveBeenCalled();
  });

  it('fills the rows with products, without telling how they were found', async () => {
    store(row('new', 'newest'));
    products.findTop.mockResolvedValue([product('p001')]);

    const [section] = await service.getSections('zh-Hant');

    expect(products.findTop).toHaveBeenCalledWith({ sort: 'newest', categoryId: null, limit: 4 });
    expect(section).toEqual({
      id: 'new',
      type: 'product-row',
      title: '標題',
      products: [expect.objectContaining({ id: 'p001', name: '商品' })],
    });
  });

  it('keeps the order of the sections when a later row is found first', async () => {
    store(row('slow', 'relevance'), row('fast', 'newest'));
    products.findTop.mockImplementation(async ({ sort }: { sort: string }) => {
      await new Promise((resolve) => setTimeout(resolve, sort === 'relevance' ? 20 : 0));
      return [product(sort)];
    });

    const sections = await service.getSections('en');

    expect(sections.map(({ id }) => id)).toEqual(['slow', 'fast']);
  });

  it('leaves out a row without products', async () => {
    store(row('empty', 'newest'), { _id: 'more', type: 'recommendations', title });
    products.findTop.mockResolvedValue([]);

    const sections = await service.getSections('en');

    expect(sections.map(({ id }) => id)).toEqual(['more']);
  });

  it('says what to do when the database has no home page', async () => {
    model.findById.mockReturnValue({ lean: () => ({ exec: () => Promise.resolve(null) }) });

    await expect(service.getSections('en')).rejects.toThrow('npm run seed');
  });
});
