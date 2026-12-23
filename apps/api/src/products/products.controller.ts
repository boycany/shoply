import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';

import { DEFAULT_LOCALE, type Page, type Product } from '@shoply/shared-types';

import { parseProductQuery } from './product-query.js';
import { toProduct } from './product.mapper.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findPage(@Query() rawQuery: Record<string, unknown>): Promise<Page<Product>> {
    const result = await this.productsService.findPage(parseProductQuery(rawQuery));
    return { ...result, items: result.items.map((product) => toProduct(product, DEFAULT_LOCALE)) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Product> {
    const product = await this.productsService.findById(id);
    if (!product) {
      throw new NotFoundException(`Product "${id}" not found`);
    }
    return toProduct(product, DEFAULT_LOCALE);
  }
}
