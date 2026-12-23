import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';

import type { Locale, Page, Product } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { parseProductQuery } from './product-query.js';
import { toProduct } from './product.mapper.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findPage(
    @Query() rawQuery: Record<string, unknown>,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Page<Product>> {
    const result = await this.productsService.findPage(parseProductQuery(rawQuery));
    return { ...result, items: result.items.map((product) => toProduct(product, locale)) };
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Product> {
    const product = await this.productsService.findById(id);
    if (!product) {
      throw new NotFoundException(`Product "${id}" not found`);
    }
    return toProduct(product, locale);
  }
}
