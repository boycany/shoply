import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ProductsModule } from '../products/products.module.js';
import { HomeController } from './home.controller.js';
import { HomeService } from './home.service.js';
import { HomePageEntity, HomePageSchema } from './schemas/home-page.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: HomePageEntity.name, schema: HomePageSchema }]),
    ProductsModule,
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
