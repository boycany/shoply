import type {
  Cart,
  CartItem,
  CartItemPriceChange,
  ListedCartItem,
  Locale,
} from '@shoply/shared-types';

import { toProduct } from '../products/product.mapper.js';
import type { LeanProduct } from '../products/products.service.js';
import type { CartItemEntity } from './schemas/cart.schema.js';

/**
 * Combines what the cart stores (which SKUs, and how many) with the products as they are now.
 * All rules about prices and availability are here, and nothing is read or written, so they can
 * be tested without a database.
 */
export function toCart(
  items: readonly CartItemEntity[],
  products: readonly LeanProduct[],
  locale: Locale,
): Cart {
  const productsById = new Map(products.map((product) => [product._id, product]));
  const cartItems = items.map((item) => toCartItem(item, productsById.get(item.productId), locale));
  const available = cartItems.filter(isAvailable);

  return {
    items: cartItems,
    totalQuantity: sum(available.map((item) => item.quantity)),
    subtotal: sum(available.map((item) => item.unitPrice * item.quantity)),
  };
}

function toCartItem(
  item: CartItemEntity,
  entity: LeanProduct | undefined,
  locale: Locale,
): CartItem {
  const { productId, sku, quantity, priceWhenAdded } = item;
  const product = entity && toProduct(entity, locale);
  const variant = product?.variants.find((candidate) => candidate.sku === sku);

  if (!product || !variant) {
    return { productId, sku, quantity, availability: 'discontinued' };
  }

  const unitPrice = variant.price ?? product.price;
  return {
    productId,
    sku,
    quantity,
    availability: availabilityOf(quantity, variant.stock),
    name: product.name,
    imageUrl: product.images[0],
    options: variant.options,
    unitPrice,
    priceWhenAdded,
    priceChange: priceChangeOf(priceWhenAdded, unitPrice),
    availableStock: variant.stock,
  };
}

/** Tells TypeScript that an available item also has a price. */
function isAvailable(item: CartItem): item is ListedCartItem {
  return item.availability === 'available';
}

function availabilityOf(quantity: number, stock: number): ListedCartItem['availability'] {
  if (stock === 0) {
    return 'out-of-stock';
  }
  return quantity > stock ? 'insufficient-stock' : 'available';
}

function priceChangeOf(before: number, now: number): CartItemPriceChange {
  if (now === before) {
    return 'none';
  }
  return now < before ? 'decreased' : 'increased';
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}
