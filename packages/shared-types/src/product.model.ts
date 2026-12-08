export interface Product {
    id: string;
    name: string;
    brand: string;
    promoText: string | null;
    description: string;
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
    /** ex: { color: "黑色", size: "M" } */
    options: Record<string, string>;
    /** optional, if not provided, use the product's price */
    price?: number;
    stock: number;
}
