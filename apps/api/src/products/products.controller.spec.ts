import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ProductsController } from './products.controller.js';
import { LeanProduct, ProductsService } from './products.service.js';

const black = { 'zh-Hant': '曜石黑', en: 'Obsidian Black' };

const leanProduct: LeanProduct = {
  _id: 'p001',
  name: { 'zh-Hant': 'Nova X5 智慧型手機', en: 'Nova X5 Smartphone' },
  brand: 'Nova',
  promoText: null,
  description: { 'zh-Hant': '測試商品。', en: 'A product for tests.' },
  highlights: [],
  images: [],
  categoryId: 'c-smartphone',
  price: 24900,
  originalPrice: null,
  tags: [],
  variants: [{ sku: 'p001-blk-128', options: { color: black }, stock: 12 }],
  rating: 4.6,
  reviewCount: 328,
  soldCount: 1520,
  createdAt: new Date('2026-11-20T10:00:00Z'),
};

describe('ProductsController', () => {
  let controller: ProductsController;
  const service = { findById: vi.fn(), findInOrder: vi.fn(), findPage: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: service }],
    }).compile();

    controller = module.get(ProductsController);
  });

  it('returns the product converted to the API shape', async () => {
    service.findById.mockResolvedValue(leanProduct);

    const product = await controller.findOne('p001', 'zh-Hant');

    expect(service.findById).toHaveBeenCalledWith('p001');
    expect(product.id).toBe('p001');
    expect(product).not.toHaveProperty('_id');
    expect(product.createdAt).toBe('2026-11-20T10:00:00.000Z');
  });

  it('looks products up by ID instead of listing them', async () => {
    service.findInOrder.mockResolvedValue([leanProduct]);

    const page = await controller.findPage({ ids: 'p001,p999' }, 'en');

    expect(service.findInOrder).toHaveBeenCalledWith(['p001', 'p999']);
    expect(service.findPage).not.toHaveBeenCalled();
    expect(page).toEqual({
      items: [expect.objectContaining({ id: 'p001' })],
      total: 1,
      page: 1,
      pageSize: 50,
    });
  });

  it('returns the text in the language of the request', async () => {
    service.findById.mockResolvedValue(leanProduct);
    service.findPage.mockResolvedValue({ items: [leanProduct], total: 1, page: 1, pageSize: 20 });

    expect((await controller.findOne('p001', 'en')).name).toBe('Nova X5 Smartphone');
    expect((await controller.findPage({}, 'en')).items[0].name).toBe('Nova X5 Smartphone');
  });

  it('parses the query and returns a page in the API shape, without the relevance score', async () => {
    const found = { ...leanProduct, score: 4 };
    service.findPage.mockResolvedValue({ items: [found], total: 21, page: 2, pageSize: 20 });

    const page = await controller.findPage({ q: ' 手機 ', page: '2' }, 'zh-Hant');

    expect(service.findPage).toHaveBeenCalledWith({
      q: '手機',
      categoryId: null,
      sort: 'relevance',
      page: 2,
      pageSize: 20,
    });
    expect(page).toMatchObject({ total: 21, page: 2, pageSize: 20 });
    expect(page.items[0].id).toBe('p001');
    expect(page.items[0]).not.toHaveProperty('_id');
    expect(page.items[0]).not.toHaveProperty('score');
  });

  it('rejects an invalid query before asking for any product', async () => {
    await expect(controller.findPage({ page: '0' }, 'zh-Hant')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.findPage).not.toHaveBeenCalled();
  });

  it('answers with PRODUCT_NOT_FOUND when the product does not exist', async () => {
    service.findById.mockResolvedValue(null);

    await expect(controller.findOne('p999', 'zh-Hant')).rejects.toMatchObject({
      response: { statusCode: 404, code: 'PRODUCT_NOT_FOUND' },
    });
  });
});
