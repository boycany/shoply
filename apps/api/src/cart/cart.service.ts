import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import type { Cart, Locale } from '@shoply/shared-types';

import { ProductsService } from '../products/products.service.js';
import { toCart } from './cart.mapper.js';
import { CartEntity, type CartItemEntity } from './schemas/cart.schema.js';

@Injectable()
export class CartService {
  constructor(
    @InjectModel(CartEntity.name) private readonly cartModel: Model<CartEntity>,
    private readonly productsService: ProductsService,
  ) {}

  /** The visitor's cart; empty without a cookie, or when the cart has expired. */
  async getCart(cartId: string | undefined, locale: Locale): Promise<Cart> {
    const cart = cartId === undefined ? null : await this.findCart(cartId);
    return this.describe(cart?.items ?? [], locale);
  }

  private findCart(cartId: string): Promise<CartEntity | null> {
    return this.cartModel.findById(cartId).lean<CartEntity>().exec();
  }

  private async describe(items: CartItemEntity[], locale: Locale): Promise<Cart> {
    const productIds = [...new Set(items.map((item) => item.productId))];
    // One query for all products, however many items there are.
    const products = productIds.length > 0 ? await this.productsService.findByIds(productIds) : [];
    return toCart(items, products, locale);
  }
}
