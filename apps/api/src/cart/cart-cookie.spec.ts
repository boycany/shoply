import { Controller, Cookies, Get, Post, Res, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { CART_COOKIE, CartCookie } from './cart-cookie.js';

/** Stands in for the cart controller, to see what a browser would really get and send. */
@Controller()
class TestController {
  constructor(private readonly cartCookie: CartCookie) {}

  @Post()
  write(@Res({ passthrough: true }) response: unknown): object {
    this.cartCookie.write(response, 'cart-1');
    return {};
  }

  @Get()
  read(@Cookies(CART_COOKIE) cartId: string | undefined): object {
    return { cartId: cartId ?? null };
  }
}

describe('CartCookie', () => {
  let app: INestApplication<App>;

  async function start(nodeEnv: string): Promise<void> {
    const module = await Test.createTestingModule({
      controllers: [TestController],
      providers: [CartCookie, { provide: ConfigService, useValue: { get: () => nodeEnv } }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  }

  async function writtenCookie(): Promise<string[]> {
    const response = await request(app.getHttpServer()).post('/').expect(201);
    const [cookie] = response.get('Set-Cookie') ?? [];
    return cookie.split('; ');
  }

  afterEach(() => app.close());

  it('writes a cookie that scripts and other sites cannot use, for 14 days', async () => {
    await start('development');

    const cookie = await writtenCookie();

    expect(cookie).toEqual(
      expect.arrayContaining([
        'shoply_cart=cart-1',
        'HttpOnly',
        'SameSite=Lax',
        'Path=/api',
        'Max-Age=1209600',
      ]),
    );
    expect(cookie).not.toContain('Secure');
  });

  it('allows it over HTTPS only in production', async () => {
    await start('production');

    expect(await writtenCookie()).toContain('Secure');
  });

  it.each([
    ['the cookie among others', 'theme=dark; shoply_cart=cart-1', 'cart-1'],
    ['no cookie', 'theme=dark', null],
  ])('reads %s', async (_case, header, cartId) => {
    await start('development');

    await request(app.getHttpServer()).get('/').set('Cookie', header).expect(200, { cartId });
  });
});
