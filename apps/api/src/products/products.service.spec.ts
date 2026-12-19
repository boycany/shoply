import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { ProductsService } from './products.service.js';
import { ProductEntity } from './schemas/product.schema.js';

describe('ProductsService', () => {
  let service: ProductsService;
  const model = { findById: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [ProductsService, { provide: getModelToken(ProductEntity.name), useValue: model }],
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
});
