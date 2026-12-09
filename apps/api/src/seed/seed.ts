import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { AppModule } from '../app.module.js';
import { CategoryEntity } from '../categories/schemas/category.schema.js';
import { buildCategories } from './categories.seed.js';

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: this script deletes data and must not run in production.');
  }

  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const categoryModel = app.get<Model<CategoryEntity>>(getModelToken(CategoryEntity.name));
    const categories = buildCategories();

    await categoryModel.deleteMany({});
    await categoryModel.insertMany(categories);

    console.log(`Seeded ${categories.length} categories.`);
  } finally {
    await app.close();
  }
}

await seed();
