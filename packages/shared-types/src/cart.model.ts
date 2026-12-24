/**
 * The visitor's cart. The visitor is known by an httpOnly cookie, so the cart has no id here.
 * Names, prices and stock are always the current ones of the products.
 */
export interface Cart {
  /** In the order they were added. */
  items: CartItem[];
  /** How many units can be bought: only items whose availability is "available" count. */
  totalQuantity: number;
  /** In New Taiwan dollars; counts the same items as totalQuantity. */
  subtotal: number;
}

/**
 * Check `availability` first: a discontinued item has no name or price, and TypeScript only
 * allows reading them once "discontinued" is ruled out.
 */
export type CartItem = ListedCartItem | DiscontinuedCartItem;

interface CartItemBase {
  productId: string;
  sku: string;
  quantity: number;
}

/** An item whose product is still in the shop, whether or not it can be bought right now. */
export interface ListedCartItem extends CartItemBase {
  /** "insufficient-stock": some are left, but fewer than the quantity in the cart. */
  availability: 'available' | 'insufficient-stock' | 'out-of-stock';
  /** In the language of the request, like the option values. */
  name: string;
  imageUrl: string;
  options: Record<string, string>;
  /** The current price of one unit. */
  unitPrice: number;
  /** Only for telling the customer about a change; amounts use unitPrice. */
  priceWhenAdded: number;
  priceChange: CartItemPriceChange;
  availableStock: number;
}

/** The product, or this variant of it, is no longer in the shop, so nothing is known about it. */
export interface DiscontinuedCartItem extends CartItemBase {
  availability: 'discontinued';
}

export type CartItemPriceChange = 'none' | 'decreased' | 'increased';

/**
 * The most units `POST /cart/items` takes at once. Adding again may bring the cart above it, up
 * to the stock.
 */
export const MAX_QUANTITY_PER_ADD = 20;

/** The body of `POST /cart/items`. */
export interface AddCartItemRequest {
  productId: string;
  sku: string;
  /** From 1 to MAX_QUANTITY_PER_ADD. */
  quantity: number;
}

/** The body of `PATCH /cart/items/:sku`. */
export interface UpdateCartItemRequest {
  /** The new quantity, not a difference; at least 1, and up to the stock. */
  quantity: number;
}
