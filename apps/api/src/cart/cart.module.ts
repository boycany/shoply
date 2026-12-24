import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CartCookie } from './cart-cookie.js';
import { CartEntity, CartSchema } from './schemas/cart.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: CartEntity.name, schema: CartSchema }])],
  providers: [CartCookie],
})
export class CartModule {}
