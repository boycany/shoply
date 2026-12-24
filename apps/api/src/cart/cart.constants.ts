/**
 * How long a cart is kept after its last change: 14 days. The cookie and the TTL index both use
 * it, so a cart and the cookie that points to it expire together. See ADR 0021.
 */
export const CART_LIFETIME_SECONDS = 14 * 24 * 60 * 60;
