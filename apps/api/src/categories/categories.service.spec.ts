import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { CategoriesService } from './categories.service.js';
import { CategoryEntity } from './schemas/category.schema.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const model = { find: vi.fn(), findById: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getModelToken(CategoryEntity.name), useValue: model },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  it('sorts categories by id so the order is stable', async () => {
    const sort = vi.fn().mockReturnValue({
      lean: () => ({ exec: () => Promise.resolve([]) }),
    });
    model.find.mockReturnValue({ sort });

    await service.findAll();

    expect(sort).toHaveBeenCalledWith({ _id: 1 });
  });

  it('returns null when the category does not exist', async () => {
    model.findById.mockReturnValue({
      lean: () => ({ exec: () => Promise.resolve(null) }),
    });

    await expect(service.findById('not-exist')).resolves.toBeNull();
  });

  it('finds the category and everything under it, reading only the IDs', async () => {
    model.find.mockReturnValue({
      lean: () => ({ exec: () => Promise.resolve([{ _id: 'c-phone' }, { _id: 'c-smartphone' }]) }),
    });

    const ids = await service.findSelfAndDescendantIds('c-phone');

    expect(model.find).toHaveBeenCalledWith(
      { $or: [{ _id: 'c-phone' }, { ancestors: 'c-phone' }] },
      { _id: 1 },
    );
    expect(ids).toEqual(['c-phone', 'c-smartphone']);
  });

  it('returns no IDs when the category does not exist', async () => {
    model.find.mockReturnValue({
      lean: () => ({ exec: () => Promise.resolve([]) }),
    });

    await expect(service.findSelfAndDescendantIds('not-exist')).resolves.toEqual([]);
  });
});
