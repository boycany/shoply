import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { AppModule } from '../app.module.js';
import { CategoryEntity } from '../categories/schemas/category.schema.js';
import { HomePageEntity } from '../home/schemas/home-page.schema.js';
import { ProductEntity } from '../products/schemas/product.schema.js';
import { buildCategories } from './categories.seed.js';
import { buildHomePage } from './home-page.seed.js';
import { buildProducts } from './products.seed.js';

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: this script deletes data and must not run in production.');
  }

  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const categoryModel = app.get<Model<CategoryEntity>>(getModelToken(CategoryEntity.name));
    const productModel = app.get<Model<ProductEntity>>(getModelToken(ProductEntity.name));
    const homePageModel = app.get<Model<HomePageEntity>>(getModelToken(HomePageEntity.name));

    const categories = buildCategories();
    const categoryIds = new Set(categories.map((category) => category._id));
    const products = buildProducts(categoryIds);
    const homePage = buildHomePage(categoryIds, new Set(products.map((product) => product._id)));

    // Mongoose only adds missing indexes on startup; this also drops those the schemas no longer have.
    const droppedIndexes = [
      ...(await categoryModel.syncIndexes()),
      ...(await productModel.syncIndexes()),
      ...(await homePageModel.syncIndexes()),
    ];
    if (droppedIndexes.length > 0) {
      console.log(`Dropped old indexes: ${droppedIndexes.join(', ')}`);
    }

    // 刪除時先刪商品，寫入時先寫分類：MongoDB 沒有外鍵，其實順序不影響結果。但「先刪參照別人的，先建被參照的」是一個好習慣，換成有外鍵的關聯式資料庫時，順序錯了就會報錯。
    await homePageModel.deleteMany({});
    await productModel.deleteMany({});
    await categoryModel.deleteMany({});
    await categoryModel.insertMany(categories);
    await productModel.insertMany(products);
    await homePageModel.create(homePage);

    console.log(
      `Seeded ${categories.length} categories, ${products.length} products and the home page.`,
    );
  } finally {
    await app.close();
  }
}

await seed();
