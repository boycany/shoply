import { ProductEntity } from '../products/schemas/product.schema.js';

export interface VariantSeed {
  sku: string;
  options: Record<string, string>;
  price?: number;
  stock: number;
}

export interface ProductSeed {
  id: string;
  name: string;
  brand: string;
  promoText?: string;
  description: string;
  categoryId: string;
  price: number;
  originalPrice?: number;
  tags?: { type: string; label: string }[];
  variants: VariantSeed[];
  rating: number;
  reviewCount: number;
  soldCount: number;
  createdAt: string;
}

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: 'p001',
    name: 'Nova X5 智慧型手機',
    brand: 'Nova',
    promoText: '限時加贈原廠保護殼',
    description: '6.5 吋螢幕、三鏡頭相機，全天候續航。',
    categoryId: 'c-smartphone',
    price: 24900,
    originalPrice: 26900,
    tags: [
      { type: 'coupon', label: '折價券' },
      { type: 'free-shipping', label: '免運' },
    ],
    variants: [
      { sku: 'p001-blk-128', options: { color: '曜石黑', capacity: '128GB' }, stock: 12 },
      {
        sku: 'p001-blk-256',
        options: { color: '曜石黑', capacity: '256GB' },
        price: 27900,
        stock: 5,
      },
      { sku: 'p001-wht-128', options: { color: '珍珠白', capacity: '128GB' }, stock: 0 },
    ],
    rating: 4.6,
    reviewCount: 328,
    soldCount: 1520,
    createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'p002',
    name: 'Nova Tab 11 平板電腦',
    brand: 'Nova',
    description: '11 吋高解析度螢幕，適合追劇與筆記。',
    categoryId: 'c-tablet',
    price: 15900,
    variants: [
      { sku: 'p002-wifi', options: { connectivity: 'Wi-Fi' }, stock: 20 },
      { sku: 'p002-5g', options: { connectivity: '5G' }, price: 19900, stock: 8 },
    ],
    rating: 4.4,
    reviewCount: 96,
    soldCount: 410,
    createdAt: '2026-10-05T10:00:00Z',
  },
  {
    id: 'p003',
    name: 'AirBeat 降噪無線耳機',
    brand: 'AirBeat',
    promoText: '雙 12 限定優惠',
    description: '主動降噪，單次充電可聽 30 小時。',
    categoryId: 'c-earphone',
    price: 4990,
    originalPrice: 5990,
    tags: [{ type: 'fast-delivery', label: '快速到貨' }],
    variants: [
      { sku: 'p003-blk', options: { color: '午夜黑' }, stock: 30 },
      { sku: 'p003-wht', options: { color: '雲朵白' }, stock: 3 },
    ],
    rating: 4.7,
    reviewCount: 812,
    soldCount: 5230,
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'p004',
    name: 'BoomCube 藍牙喇叭',
    brand: 'BoomCube',
    description: '小巧機身，IPX7 防水，戶外露營好夥伴。',
    categoryId: 'c-speaker',
    price: 2490,
    variants: [{ sku: 'p004-gry', options: { color: '深灰' }, stock: 15 }],
    rating: 4.3,
    reviewCount: 57,
    soldCount: 230,
    createdAt: '2026-08-18T10:00:00Z',
  },
  {
    id: 'p005',
    name: 'PureFoam 胺基酸洗面乳',
    brand: 'PureFoam',
    description: '溫和胺基酸配方，敏感肌適用。',
    categoryId: 'c-cleanser',
    price: 399,
    tags: [{ type: 'free-shipping', label: '免運' }],
    variants: [
      { sku: 'p005-100', options: { size: '100ml' }, stock: 60 },
      { sku: 'p005-150', options: { size: '150ml' }, price: 529, stock: 40 },
    ],
    rating: 4.5,
    reviewCount: 1203,
    soldCount: 9800,
    createdAt: '2026-06-10T10:00:00Z',
  },
  {
    id: 'p006',
    name: 'Glow 維他命 C 精華液',
    brand: 'Glow',
    description: '高濃度維他命 C，提亮膚色。',
    categoryId: 'c-serum',
    price: 1280,
    originalPrice: 1480,
    variants: [{ sku: 'p006-30', options: { size: '30ml' }, stock: 25 }],
    rating: 4.2,
    reviewCount: 210,
    soldCount: 860,
    createdAt: '2026-09-22T10:00:00Z',
  },
  {
    id: 'p007',
    name: 'Velvet 霧面唇膏',
    brand: 'Velvet',
    promoText: '新色上市',
    description: '絲絨霧面質地，持久不掉色。',
    categoryId: 'c-lipstick',
    price: 650,
    tags: [{ type: 'limited', label: '限量' }],
    variants: [
      { sku: 'p007-r01', options: { color: '01 經典紅' }, stock: 18 },
      { sku: 'p007-r02', options: { color: '02 玫瑰豆沙' }, stock: 22 },
      { sku: 'p007-r03', options: { color: '03 楓葉棕' }, stock: 0 },
    ],
    rating: 4.8,
    reviewCount: 432,
    soldCount: 2100,
    createdAt: '2026-12-10T10:00:00Z',
  },
  {
    id: 'p008',
    name: 'IronChef 不沾平底鍋',
    brand: 'IronChef',
    description: '鈦金屬塗層，少油也不沾。',
    categoryId: 'c-cookware',
    price: 1680,
    variants: [
      { sku: 'p008-24', options: { size: '24cm' }, stock: 14 },
      { sku: 'p008-28', options: { size: '28cm' }, price: 1980, stock: 9 },
    ],
    rating: 4.4,
    reviewCount: 145,
    soldCount: 690,
    createdAt: '2026-07-30T10:00:00Z',
  },
  {
    id: 'p009',
    name: 'CloudRest 記憶枕',
    brand: 'CloudRest',
    description: '慢回彈記憶棉，貼合頸部曲線。',
    categoryId: 'c-pillow',
    price: 990,
    variants: [
      { sku: 'p009-std', options: { height: '標準' }, stock: 35 },
      { sku: 'p009-low', options: { height: '低枕' }, stock: 20 },
    ],
    rating: 4.1,
    reviewCount: 88,
    soldCount: 520,
    createdAt: '2026-05-14T10:00:00Z',
  },
  {
    id: 'p010',
    name: 'SoundLite 運動耳機',
    brand: 'SoundLite',
    description: '耳掛式設計，運動不易掉落。',
    categoryId: 'c-earphone',
    price: 1290,
    variants: [{ sku: 'p010-blk', options: { color: '黑色' }, stock: 0 }],
    rating: 3.9,
    reviewCount: 41,
    soldCount: 150,
    createdAt: '2026-04-02T10:00:00Z',
  },
];

/** ISO 字串結尾必須帶時區：`Z` 或 `+08:00` 這類格式 */
const TIMEZONE_SUFFIX = /(Z|[+-]\d{2}:\d{2})$/;

export function buildProducts(
  categoryIds: Set<string>,
  seeds: ProductSeed[] = PRODUCT_SEEDS,
): ProductEntity[] {
  const seenSkus = new Set<string>();

  return seeds.map((seed) => {
    validateProduct(seed, categoryIds, seenSkus);
    return toProductEntity(seed);
  });
}

function validateProduct(seed: ProductSeed, categoryIds: Set<string>, seenSkus: Set<string>) {
  if (!categoryIds.has(seed.categoryId)) {
    throw new Error(`Product "${seed.id}" has an unknown category "${seed.categoryId}".`);
  }

  if (seed.variants.length === 0) {
    throw new Error(`Product "${seed.id}" must have at least one variant.`);
  }

  for (const variant of seed.variants) {
    if (seenSkus.has(variant.sku)) {
      throw new Error(`Product "${seed.id}" has a duplicate SKU "${variant.sku}".`);
    }
    seenSkus.add(variant.sku);
  }

  const createdAt = new Date(seed.createdAt);
  if (!TIMEZONE_SUFFIX.test(seed.createdAt) || Number.isNaN(createdAt.getTime())) {
    throw new Error(
      `Product "${seed.id}" has an invalid createdAt "${seed.createdAt}": use an ISO string with a time zone.`,
    );
  }
}

function toProductEntity(seed: ProductSeed): ProductEntity {
  return {
    _id: seed.id,
    name: seed.name,
    brand: seed.brand,
    promoText: seed.promoText ?? null,
    description: seed.description,
    images: [1, 2, 3].map((n) => `https://picsum.photos/seed/${seed.id}-${n}/600/600`),
    categoryId: seed.categoryId,
    price: seed.price,
    originalPrice: seed.originalPrice ?? null,
    tags: seed.tags ?? [],
    variants: seed.variants.map((variant) => ({
      sku: variant.sku,
      options: new Map(Object.entries(variant.options)),
      price: variant.price,
      stock: variant.stock,
    })),
    rating: seed.rating,
    reviewCount: seed.reviewCount,
    soldCount: seed.soldCount,
    createdAt: new Date(seed.createdAt),
  };
}
