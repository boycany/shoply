import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ProductsModule } from '../products/products.module.js';
import { CartCookie } from './cart-cookie.js';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { CartEntity, CartSchema } from './schemas/cart.schema.js';

@Module({
  imports: [
    ProductsModule,
    MongooseModule.forFeature([{ name: CartEntity.name, schema: CartSchema }]),
  ],
  controllers: [CartController],
  providers: [CartCookie, CartService],
})
export class CartModule {}
