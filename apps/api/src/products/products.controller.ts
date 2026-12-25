import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';

import { MAX_PRODUCT_IDS, type Locale, type Page, type Product } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { parseProductIds, parseProductQuery } from './product-query.js';
import { toProduct } from './product.mapper.js';
import { ProductsService, type LeanProduct } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findPage(
    @Query() rawQuery: Record<string, unknown>,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Page<Product>> {
    const ids = parseProductIds(rawQuery);
    const result = ids
      ? toSinglePage(await this.productsService.findInOrder(ids))
      : await this.productsService.findPage(parseProductQuery(rawQuery));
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

/** Products looked up by ID always fit on one page. */
function toSinglePage(items: LeanProduct[]): Page<LeanProduct> {
  return { items, total: items.length, page: 1, pageSize: MAX_PRODUCT_IDS };
}
