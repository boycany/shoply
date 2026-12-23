import type { Locale, Product, Variant } from '@shoply/shared-types';

import type { LeanProduct } from './products.service.js';

/** The database document as the API shows it: with `id`, and the text in one language. */
export function toProduct(entity: LeanProduct, locale: Locale): Product {
  return {
    id: entity._id,
    name: entity.name[locale],
    brand: entity.brand,
    promoText: entity.promoText?.[locale] ?? null,
    description: entity.description[locale],
    highlights: entity.highlights.map((highlight) => highlight[locale]),
    images: entity.images,
    categoryId: entity.categoryId,
    price: entity.price,
    originalPrice: entity.originalPrice,
    tags: entity.tags.map((tag) => ({ type: tag.type, label: tag.label[locale] })),
    variants: entity.variants.map((variant) => toVariant(variant, locale)),
    rating: entity.rating,
    reviewCount: entity.reviewCount,
    soldCount: entity.soldCount,
    createdAt: entity.createdAt.toISOString(),
  };
}

function toVariant(variant: LeanProduct['variants'][number], locale: Locale): Variant {
  const options = Object.entries(variant.options).map(([key, value]) => [key, value[locale]]);
  return {
    sku: variant.sku,
    options: Object.fromEntries(options),
    price: variant.price,
    stock: variant.stock,
  };
}
