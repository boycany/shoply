import { Controller, Get, NotFoundException, Param } from '@nestjs/common';

import type { Product } from '@shoply/shared-types';

import { toProduct } from './product.mapper.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Product> {
    const product = await this.productsService.findById(id);
    if (!product) {
      throw new NotFoundException(`Product "${id}" not found`);
    }
    return toProduct(product);
  }
}
