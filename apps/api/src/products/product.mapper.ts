import type { Product, Variant } from '@shoply/shared-types';

import type { LeanProduct } from './products.service.js';

export function toProduct(entity: LeanProduct): Product {
  return {
    id: entity._id,
    name: entity.name,
    brand: entity.brand,
    promoText: entity.promoText,
    description: entity.description,
    images: entity.images,
    categoryId: entity.categoryId,
    price: entity.price,
    originalPrice: entity.originalPrice,
    tags: entity.tags.map((tag) => ({ type: tag.type, label: tag.label })),
    variants: entity.variants.map(toVariant),
    rating: entity.rating,
    reviewCount: entity.reviewCount,
    soldCount: entity.soldCount,
    createdAt: entity.createdAt.toISOString(),
  };
}

function toVariant(variant: LeanProduct['variants'][number]): Variant {
  return {
    sku: variant.sku,
    options: { ...variant.options },
    price: variant.price,
    stock: variant.stock,
  };
}
