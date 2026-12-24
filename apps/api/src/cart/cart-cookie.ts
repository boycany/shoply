import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';

import { CART_LIFETIME_SECONDS } from './cart.constants.js';

/** Holds the id of the visitor's cart. Read it with `@Cookies(CART_COOKIE)`. */
export const CART_COOKIE = 'shoply_cart';

/** Writes the cookie that tells whose cart it is. See ADR 0006 and ADR 0021. */
@Injectable()
export class CartCookie {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly config: ConfigService,
  ) {}

  /** Call it on every change of the cart: each time the cookie lasts another 14 days. */
  write(response: unknown, cartId: string): void {
    this.adapterHost.httpAdapter.setCookie(response, CART_COOKIE, cartId, {
      // JavaScript cannot read it, so a malicious script cannot steal it.
      httpOnly: true,
      // Not sent with requests that other sites make to change the cart.
      sameSite: 'lax',
      // Over HTTPS only; not in development, where not every browser accepts it on localhost.
      secure: this.config.get<string>('NODE_ENV') === 'production',
      // Only the API needs it, not every script and image.
      path: '/api',
      // In seconds. Without it the cookie would be gone when the browser closes.
      maxAge: CART_LIFETIME_SECONDS,
    });
  }
}
