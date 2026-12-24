import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CartEntity, CartSchema } from './schemas/cart.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: CartEntity.name, schema: CartSchema }])],
})
export class CartModule {}
