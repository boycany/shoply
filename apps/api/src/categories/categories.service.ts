import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { CategoryEntity } from './schemas/category.schema.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(CategoryEntity.name) private readonly categoryModel: Model<CategoryEntity>,
  ) {}

  findAll(): Promise<CategoryEntity[]> {
    return this.categoryModel.find().sort({ _id: 1 }).lean<CategoryEntity[]>().exec();
  }

  findById(id: string): Promise<CategoryEntity | null> {
    return this.categoryModel.findById(id).lean<CategoryEntity>().exec();
  }
}
