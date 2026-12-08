/** Don't need id, use http cookies got the cart from backend */
export interface Cart {
    items: CartItem[];
    updatedAt: string;
    /** 只計算可購買的品項 */
    totalQuantity: number;
    /** 只計算可購買的品項 */
    subtotal: number;
}

export interface CartItem {
    productId: string;
    sku: string;
    name: string;
    imageUrl: string;
    options: Record<string, string>;
    quantity: number;
    unitPrice: number;
    priceWhenAdded: number;
    priceChange: CartItemPriceChange;
    availability: CartItemAvailability;
    availableStock: number;
}

export type CartItemPriceChange = "none" | "decreased" | "increased";

/** 可購買, 庫存不足, 售完, 已下架 */
export type CartItemAvailability =
    "available" | "insufficient-stock" | "out-of-stock" | "discontinued";
