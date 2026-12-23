/** Text comes in the language of the request; see `locale` in docs/api.md. */
export interface Product {
  id: string;
  name: string;
  brand: string;
  promoText: string | null;
  description: string;
  /** Short selling points, shown as a list. */
  highlights: string[];
  images: string[];
  categoryId: string;
  price: number;
  originalPrice: number | null;
  tags: ProductTag[];
  variants: Variant[];
  rating: number;
  reviewCount: number;
  soldCount: number;
  createdAt: string;
}

export interface ProductTag {
  type: string;
  label: string;
}

export interface Variant {
  /** Globally unique and stable, e.g. "p001-blk-128" or "s001-m". Never derived from display labels. */
  sku: string;
  /** Keys are English and the same in every language; values are display text: { color: "黑色" }. */
  options: Record<string, string>;
  /** optional, if not provided, use the product's price */
  price?: number;
  stock: number;
}
