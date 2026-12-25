import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { HomePageEntity, HomePageSchema } from './schemas/home-page.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: HomePageEntity.name, schema: HomePageSchema }])],
})
export class HomeModule {}
