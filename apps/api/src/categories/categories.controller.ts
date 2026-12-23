import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';

import type { Category, Locale } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { CategoriesService } from './categories.service.js';
import { toCategory } from './category.mapper.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async findAll(@Query('locale', ParseLocalePipe) locale: Locale): Promise<Category[]> {
    const categories = await this.categoriesService.findAll();
    return categories.map((category) => toCategory(category, locale));
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Category> {
    const category = await this.categoriesService.findById(id);
    if (!category) {
      throw new NotFoundException(`Category "${id}" not found`);
    }
    return toCategory(category, locale);
  }
}
