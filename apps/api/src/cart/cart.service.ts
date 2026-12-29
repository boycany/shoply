import { randomUUID } from 'node:crypto';
import { HttpStatus, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type UpdateQuery } from 'mongoose';

import type {
  AddCartItemRequest,
  Cart,
  InsufficientStockDetails,
  Locale,
} from '@shoply/shared-types';

import { ApiException } from '../errors/api-exception.js';
import { ProductsService } from '../products/products.service.js';
import { toCart } from './cart.mapper.js';
import { CartEntity, type CartItemEntity } from './schemas/cart.schema.js';

/**
 * How many times adding an item is tried in all. Once is nearly always enough; but when another
 * request changes the cart between reading and updating it, it starts again.
 */
const MAX_ATTEMPTS = 3;

/** A changed cart, and the ID for the visitor's cookie: a new one when the cart is new. */
export interface CartChange {
  cartId: string;
  cart: Cart;
}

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

  /**
   * Adds units of a variant to the cart, on top of those already in it. The first item creates
   * the cart. Stock is only checked, not reserved.
   *
   * Requests may arrive at the same time (two tabs, a double click). So the new quantity is never
   * worked out here and written back: the later write would undo the earlier one. The cart is
   * read only to choose the update; the update itself carries its condition in the filter, and
   * MongoDB runs updates of one document one after the other.
   */
  async addItem(
    cartId: string | undefined,
    { productId, sku, quantity }: AddCartItemRequest,
    locale: Locale,
  ): Promise<CartChange> {
    const { price, stock } = await this.findVariant(productId, sku);
    const item: CartItemEntity = { productId, sku, quantity, priceWhenAdded: price };

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const cart = cartId === undefined ? null : await this.findCart(cartId);
      const quantityInCart = cart?.items.find((existing) => existing.sku === sku)?.quantity ?? 0;
      if (quantityInCart + quantity > stock) {
        throw insufficientStock({ sku, availableStock: stock, quantityInCart });
      }

      // An update finds nothing when the cart changed after it was read; then start again.
      const changed = !cart
        ? await this.createCart(item)
        : quantityInCart > 0
          ? await this.increaseQuantity(cart._id, item, stock)
          : await this.appendItem(cart._id, item);
      if (changed) {
        return { cartId: changed._id, cart: await this.describe(changed.items, locale) };
      }
    }

    throw new ServiceUnavailableException('The cart is being changed elsewhere. Try again.');
  }

  /** Sets the quantity of an item. The price when added stays: only adding it again updates it. */
  async updateQuantity(
    cartId: string | undefined,
    sku: string,
    quantity: number,
    locale: Locale,
  ): Promise<CartChange> {
    const cart = cartId === undefined ? null : await this.findCart(cartId);
    const item = cart?.items.find((existing) => existing.sku === sku);
    if (!cart || !item) {
      throw cartItemNotFound(sku);
    }

    const { stock } = await this.findVariant(item.productId, sku);
    if (quantity > stock) {
      throw insufficientStock({ sku, availableStock: stock, quantityInCart: item.quantity });
    }

    return this.changeItem(cart._id, sku, { $set: { 'items.$.quantity': quantity } }, locale);
  }

  /** Works for discontinued items too: the product is not looked up before. */
  async removeItem(cartId: string | undefined, sku: string, locale: Locale): Promise<CartChange> {
    if (cartId === undefined) {
      throw cartItemNotFound(sku);
    }
    return this.changeItem(cartId, sku, { $pull: { items: { sku } } }, locale);
  }

  /** Changes an item in one update, or throws a 404 when the cart or the item is not there. */
  private async changeItem(
    cartId: string,
    sku: string,
    { $set, ...update }: UpdateQuery<CartEntity>,
    locale: Locale,
  ): Promise<CartChange> {
    const cart = await this.cartModel
      .findOneAndUpdate(
        { _id: cartId, 'items.sku': sku },
        { ...update, $set: { ...$set, updatedAt: new Date() } },
        { returnDocument: 'after' },
      )
      .lean<CartEntity>()
      .exec();
    if (!cart) {
      throw cartItemNotFound(sku);
    }
    return { cartId, cart: await this.describe(cart.items, locale) };
  }

  /**
   * Always with an ID of its own, even when the cookie holds one whose cart has expired: an ID
   * chosen by the browser could be one that somebody else knows.
   */
  private async createCart(item: CartItemEntity): Promise<CartEntity> {
    const cart: CartEntity = { _id: randomUUID(), items: [item], updatedAt: new Date() };
    await this.cartModel.create(cart);
    return cart;
  }

  /** null when the item is gone, or when its quantity has grown so much that this is too many. */
  private increaseQuantity(
    cartId: string,
    { sku, quantity, priceWhenAdded }: CartItemEntity,
    stock: number,
  ): Promise<CartEntity | null> {
    return this.cartModel
      .findOneAndUpdate(
        { _id: cartId, items: { $elemMatch: { sku, quantity: { $lte: stock - quantity } } } },
        {
          // `$` is the item that $elemMatch found.
          $inc: { 'items.$.quantity': quantity },
          // The customer has just seen the current price, so there is no change to point out.
          $set: { 'items.$.priceWhenAdded': priceWhenAdded, updatedAt: new Date() },
        },
        { returnDocument: 'after' },
      )
      .lean<CartEntity>()
      .exec();
  }

  /** null when the cart is gone, or when it holds this SKU by now: it may appear only once. */
  private appendItem(cartId: string, item: CartItemEntity): Promise<CartEntity | null> {
    return this.cartModel
      .findOneAndUpdate(
        { _id: cartId, 'items.sku': { $ne: item.sku } },
        { $push: { items: item }, $set: { updatedAt: new Date() } },
        { returnDocument: 'after' },
      )
      .lean<CartEntity>()
      .exec();
  }

  /** The current price and stock of a variant, or a 404 when the shop does not have it. */
  private async findVariant(
    productId: string,
    sku: string,
  ): Promise<{ price: number; stock: number }> {
    const product = await this.productsService.findById(productId);
    const variant = product?.variants.find((candidate) => candidate.sku === sku);
    if (!product || !variant) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'PRODUCT_NOT_FOUND',
        `Product "${productId}" with SKU "${sku}" not found.`,
      );
    }
    return { price: variant.price ?? product.price, stock: variant.stock };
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

function insufficientStock(details: InsufficientStockDetails): ApiException {
  return new ApiException(
    HttpStatus.CONFLICT,
    'INSUFFICIENT_STOCK',
    `Only ${details.availableStock} of "${details.sku}" in stock; the cart holds ${details.quantityInCart}.`,
    { ...details },
  );
}

function cartItemNotFound(sku: string): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    'CART_ITEM_NOT_FOUND',
    `"${sku}" is not in the cart.`,
  );
}
