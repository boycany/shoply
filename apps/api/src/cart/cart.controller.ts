import { Body, Controller, Cookies, Get, Header, HttpCode, Post, Query, Res } from '@nestjs/common';

import type { Cart, Locale } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { parseAddCartItem } from './cart-body.js';
import { CART_COOKIE, CartCookie } from './cart-cookie.js';
import { CartService, type CartChange } from './cart.service.js';

@Controller('cart')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly cartCookie: CartCookie,
  ) {}

  @Get()
  // The same URL answers with a different cart for every visitor, so nothing may keep a copy.
  @Header('Cache-Control', 'no-store')
  getCart(
    @Cookies(CART_COOKIE) cartId: string | undefined,
    @Query('locale', ParseLocalePipe) locale: Locale,
  ): Promise<Cart> {
    return this.cartService.getCart(cartId, locale);
  }

  @Post('items')
  // Not 201: the answer is the changed cart, not a new resource with a URL of its own.
  @HttpCode(200)
  async addItem(
    @Cookies(CART_COOKIE) cartId: string | undefined,
    @Body() body: unknown,
    @Query('locale', ParseLocalePipe) locale: Locale,
    @Res({ passthrough: true }) response: unknown,
  ): Promise<Cart> {
    return this.answer(
      response,
      await this.cartService.addItem(cartId, parseAddCartItem(body), locale),
    );
  }

  /** Every change answers with the whole cart, and keeps the cookie for another 14 days. */
  private answer(response: unknown, { cartId, cart }: CartChange): Cart {
    this.cartCookie.write(response, cartId);
    return cart;
  }
}
