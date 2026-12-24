import { Controller, Cookies, Get, Header, Query } from '@nestjs/common';

import type { Cart, Locale } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { CART_COOKIE } from './cart-cookie.js';
import { CartService } from './cart.service.js';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  // The same URL answers with a different cart for every visitor, so nothing may keep a copy.
  @Header('Cache-Control', 'no-store')
  getCart(
    @Cookies(CART_COOKIE) cartId: string | undefined,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Cart> {
    return this.cartService.getCart(cartId, locale);
  }
}
