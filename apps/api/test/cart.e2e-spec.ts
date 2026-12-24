import type { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { CART_COOKIE } from '../src/cart/cart-cookie.js';
import { CartEntity } from '../src/cart/schemas/cart.schema.js';
import { ProductEntity } from '../src/products/schemas/product.schema.js';
import { buildCategories } from '../src/seed/categories.seed.js';
import { buildProducts } from '../src/seed/products.seed.js';

/** Dropped after the tests, so it must never be the database used for development. */
const TEST_DATABASE = 'shoply-e2e';

/**
 * The cart API on a real MongoDB: what the unit tests cannot show, above all requests at the
 * same time and the TTL index. Needs `docker compose up -d` and `apps/api/.env`.
 */
describe('Cart (e2e)', () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let carts: Model<CartEntity>;
  let products: Model<ProductEntity>;

  beforeAll(async () => {
    // The same server as in development, but another database on it.
    if (!process.env.MONGODB_URI) {
      process.loadEnvFile('.env');
    }
    const uri = new URL(process.env.MONGODB_URI as string);
    uri.pathname = `/${TEST_DATABASE}`;
    process.env.MONGODB_URI = uri.toString();

    // Imported only now, because AppModule reads the environment while it is being imported.
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    // main.ts does not run here; without the prefix the cookie's path would not match.
    app.setGlobalPrefix('api');
    // Listening already, so that requests can be sent at the same time.
    await app.listen(0);

    connection = app.get<Connection>(getConnectionToken());
    carts = app.get<Model<CartEntity>>(getModelToken(CartEntity.name));
    products = app.get<Model<ProductEntity>>(getModelToken(ProductEntity.name));
    await carts.init();

    const categoryIds = new Set(buildCategories().map((category) => category._id));
    await products.deleteMany({});
    await products.insertMany(buildProducts(categoryIds));
  }, 30_000);

  afterAll(async () => {
    if (connection?.name === TEST_DATABASE) {
      await connection.dropDatabase();
    }
    await app?.close();
  });

  /** A browser of its own: keeps the cookies it gets and sends them back. */
  function visitor() {
    return request.agent(app.getHttpServer());
  }

  function item(sku: string, quantity = 1) {
    return { productId: sku.split('-')[0], sku, quantity };
  }

  it('lets a visitor add, change and remove items', async () => {
    const browser = visitor();
    await browser.get('/api/cart').expect(200, { items: [], totalQuantity: 0, subtotal: 0 });

    await browser.post('/api/cart/items').send(item('p001-blk-128', 2)).expect(200);
    await browser.post('/api/cart/items').send(item('p001-blk-128', 1)).expect(200);
    await browser.post('/api/cart/items').send(item('p003-blk', 1)).expect(200);

    const { body: cart } = await browser.get('/api/cart?locale=en').expect(200);
    expect(cart.items.map((line: { quantity: number }) => line.quantity)).toEqual([3, 1]);
    expect(cart.items[0]).toMatchObject({
      name: 'Nova X5 Phone',
      options: { color: 'Obsidian Black', capacity: '128GB' },
      availability: 'available',
    });
    expect(cart).toMatchObject({ totalQuantity: 4, subtotal: 3 * 24900 + 4990 });

    const changed = await browser.patch('/api/cart/items/p001-blk-128').send({ quantity: 1 });
    expect(changed.body.totalQuantity).toBe(2);

    const removed = await browser.delete('/api/cart/items/p003-blk').expect(200);
    expect(removed.body.items).toHaveLength(1);
  });

  it('keeps the carts of two visitors apart', async () => {
    const [first, second] = [visitor(), visitor()];
    await first.post('/api/cart/items').send(item('p003-blk')).expect(200);

    const { body: cart } = await second.get('/api/cart').expect(200);

    expect(cart.items).toEqual([]);
  });

  it('counts every unit when requests arrive at the same time', async () => {
    const browser = visitor();
    await browser.post('/api/cart/items').send(item('p009-std')).expect(200);

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => browser.post('/api/cart/items').send(item('p009-std'))),
    );

    expect(responses.map((response) => response.status)).toEqual(Array(10).fill(200));
    const { body: cart } = await browser.get('/api/cart');
    expect(cart.items[0].quantity).toBe(11);
  });

  it('lists a SKU once when it is first added several times at once', async () => {
    const browser = visitor();
    await browser.post('/api/cart/items').send(item('p009-std')).expect(200);

    await Promise.all(
      Array.from({ length: 3 }, () => browser.post('/api/cart/items').send(item('p009-low'))),
    );

    const { body: cart } = await browser.get('/api/cart');
    expect(cart.items).toHaveLength(2);
    expect(cart.items[1]).toMatchObject({ sku: 'p009-low', quantity: 3 });
  });

  it('never goes above the stock, even with requests at the same time', async () => {
    const browser = visitor();
    await browser.post('/api/cart/items').send(item('p009-std')).expect(200);

    // Only 3 of p003-wht are in stock.
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => browser.post('/api/cart/items').send(item('p003-wht'))),
    );

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([200, 200, 200, 409, 409]);
    const { body: cart } = await browser.get('/api/cart');
    expect(cart.items[1].quantity).toBe(3);
  });

  it('shows the current price, and that it has dropped', async () => {
    const browser = visitor();
    await browser.post('/api/cart/items').send(item('p004-gry')).expect(200);

    await products.updateOne({ _id: 'p004' }, { $set: { price: 1990 } });

    const { body: cart } = await browser.get('/api/cart');
    expect(cart.items[0]).toMatchObject({
      unitPrice: 1990,
      priceWhenAdded: 2490,
      priceChange: 'decreased',
    });
    expect(cart.subtotal).toBe(1990);
  });

  it('refuses a MongoDB operator in place of a SKU', async () => {
    const response = await visitor()
      .post('/api/cart/items')
      .send({ productId: 'p001', sku: { $ne: null }, quantity: 1 })
      .expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('does not adopt a cart ID chosen by the browser', async () => {
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Cookie', `${CART_COOKIE}=chosen`)
      .send(item('p003-blk'))
      .expect(200);

    expect(await carts.exists({ _id: 'chosen' })).toBeNull();
  });

  it('has the TTL index that deletes carts after 14 days', async () => {
    const indexes = await carts.collection.indexes();

    expect(indexes).toContainEqual(
      expect.objectContaining({
        key: { updatedAt: 1 },
        expireAfterSeconds: 14 * 24 * 60 * 60,
      }),
    );
  });
});
