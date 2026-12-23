import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { CategoryEntity } from './schemas/category.schema.js';

const earphone: CategoryEntity = {
  _id: 'c-earphone',
  name: { 'zh-Hant': '耳機', en: 'Headphones' },
  parentId: 'c-av',
  ancestors: ['c-3c', 'c-av'],
};

describe('CategoriesController', () => {
  let controller: CategoriesController;
  const service = { findAll: vi.fn(), findById: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: service }],
    }).compile();

    controller = module.get(CategoriesController);
  });

  it('returns categories with id instead of _id', async () => {
    service.findAll.mockResolvedValue([earphone]);

    await expect(controller.findAll('zh-Hant')).resolves.toEqual([
      { id: 'c-earphone', name: '耳機', parentId: 'c-av', ancestors: ['c-3c', 'c-av'] },
    ]);
  });

  it('returns names in the language of the request', async () => {
    service.findAll.mockResolvedValue([earphone]);
    service.findById.mockResolvedValue(earphone);

    expect((await controller.findAll('en'))[0].name).toBe('Headphones');
    expect((await controller.findOne('c-earphone', 'en')).name).toBe('Headphones');
  });

  it('returns a single category by id', async () => {
    service.findById.mockResolvedValue(earphone);

    await expect(controller.findOne('c-earphone', 'zh-Hant')).resolves.toEqual({
      id: 'c-earphone',
      name: '耳機',
      parentId: 'c-av',
      ancestors: ['c-3c', 'c-av'],
    });
  });

  it('throws NotFoundException when the category does not exist', async () => {
    service.findById.mockResolvedValue(null);

    await expect(controller.findOne('not-exist', 'zh-Hant')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
