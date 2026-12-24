import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import { CART_LIFETIME_SECONDS } from '../cart.constants.js';

// --- child schema: cart item ---

/** Only what cannot be looked up: names, prices and stock come from the product when it is read. */
@Schema({ _id: false })
export class CartItemEntity {
  @Prop({ required: true })
  productId: string;

  /** Which variant of the product. A cart holds each SKU once. */
  @Prop({ required: true })
  sku: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  /** Only for telling the customer that the price changed, never for totals. See ADR 0005. */
  @Prop({ required: true, min: 0 })
  priceWhenAdded: number;
}

const CartItemSchema = SchemaFactory.createForClass(CartItemEntity);

// --- main schema: cart ---

@Schema({ collection: 'carts', versionKey: false })
export class CartEntity {
  /** A random UUID, also the value of the visitor's cookie: whoever knows it can use the cart. */
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: [CartItemSchema], default: [] })
  items: CartItemEntity[];

  /** Set on every change, and not when the cart is only read. */
  @Prop({ required: true })
  updatedAt: Date;
}

export type CartDocument = HydratedDocument<CartEntity>;

export const CartSchema = SchemaFactory.createForClass(CartEntity);

// A TTL index: MongoDB itself deletes a cart this long after its updatedAt. When the lifetime
// changes, the old index has to be dropped first: MongoDB refuses to create it again with
// another expireAfterSeconds.
CartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: CART_LIFETIME_SECONDS });
