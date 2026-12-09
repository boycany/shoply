import { Controller, Get, NotFoundException, Param } from '@nestjs/common';

import { Category } from '@shoply/shared-types';

import { CategoriesService } from './categories.service.js';
import { toCategory } from './category.mapper.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async findAll(): Promise<Category[]> {
    const categories = await this.categoriesService.findAll();
    return categories.map(toCategory);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Category> {
    const category = await this.categoriesService.findById(id);
    if (!category) {
      throw new NotFoundException(`Category "${id}" not found`);
    }
    return toCategory(category);
  }
}
