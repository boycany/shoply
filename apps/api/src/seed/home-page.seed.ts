import {
  HOME_PAGE_ID,
  type HomeLinkEntity,
  type HomePageEntity,
  type HomeSectionEntity,
} from '../home/schemas/home-page.schema.js';
import { text, toLocalizedText } from './seed-text.js';

/** Placeholder photos, like the product images. */
function image(name: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${name}/${width}/${height}`;
}

const SECTIONS: HomeSectionEntity[] = [
  {
    _id: 'featured',
    type: 'carousel',
    slides: [
      {
        _id: 'headphones',
        title: text('把通勤變成你的時間', 'Make the commute your own'),
        text: text(
          '主動降噪讓車廂安靜下來，單次充電可聽 30 小時。',
          'Noise cancelling quiets the train, and one charge lasts 30 hours.',
        ),
        imageUrl: image('home-headphones', 1040, 1168),
        link: { label: text('看降噪耳機', 'See AirBeat'), target: 'product', targetId: 'p003' },
      },
      {
        _id: 'phones',
        title: text('新的一年，換一支新手機', 'A new phone for the new year'),
        text: text(
          '從入門到旗艦，找到適合你的那一支。',
          'From entry level to flagship, find the one that suits you.',
        ),
        imageUrl: image('home-phones', 1040, 1168),
        link: {
          label: text('逛智慧型手機', 'Shop smartphones'),
          target: 'category',
          targetId: 'c-smartphone',
        },
      },
      {
        _id: 'skincare',
        title: text('換季的肌膚，需要多一點保濕', 'Extra moisture for the change of season'),
        text: text(
          '精華液與洗面乳，從每天的基礎保養開始。',
          'Serums and cleansers for a simple routine, every day.',
        ),
        imageUrl: image('home-skincare', 1040, 1168),
        link: {
          label: text('逛臉部保養', 'Shop skincare'),
          target: 'category',
          targetId: 'c-skincare',
        },
      },
    ],
  },
  {
    _id: 'best-selling',
    type: 'product-row',
    title: text('熱銷商品', 'Best sellers'),
    sort: 'relevance',
    categoryId: null,
    limit: 4,
  },
  {
    _id: 'pillows',
    type: 'promo',
    title: text('睡得好，從枕頭開始', 'Good sleep starts with the pillow'),
    text: text(
      '記憶枕、乳膠枕、羽絲絨枕，不同的軟硬與高度，依照你習慣的睡姿挑選。',
      'Memory foam, latex or down-like: pick the height and firmness that fit the way you sleep.',
    ),
    imageUrl: image('home-pillows', 1440, 1206),
    link: { label: text('挑選枕頭', 'Shop pillows'), target: 'category', targetId: 'c-pillow' },
  },
  {
    _id: 'new-arrivals',
    type: 'product-row',
    title: text('新品上架', 'New arrivals'),
    sort: 'newest',
    categoryId: null,
    limit: 4,
  },
  {
    _id: 'recently-viewed',
    type: 'recently-viewed',
    title: text('最近瀏覽', 'Recently viewed'),
  },
  {
    _id: 'recommendations',
    type: 'recommendations',
    title: text('為你推薦', 'Recommended for you'),
  },
];

/**
 * The home page, or an error when a link leads nowhere or a translation is missing. MongoDB
 * would accept both.
 */
export function buildHomePage(
  categoryIds: ReadonlySet<string>,
  productIds: ReadonlySet<string>,
  sections: HomeSectionEntity[] = SECTIONS,
): HomePageEntity {
  const ids = sections.map((section) => section._id);
  const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicate !== undefined) {
    throw new Error(`Two home sections have the ID "${duplicate}".`);
  }

  for (const section of sections) {
    checkSection(section, { category: categoryIds, product: productIds });
  }
  return { _id: HOME_PAGE_ID, sections };
}

type KnownIds = Record<HomeLinkEntity['target'], ReadonlySet<string>>;

function checkSection(section: HomeSectionEntity, knownIds: KnownIds): void {
  const owner = `Home section "${section._id}"`;

  if (section.type === 'product-row' && section.categoryId !== null) {
    checkId('category', section.categoryId, knownIds, owner);
  }
  // The carousel has these fields in every slide, the other sections in themselves.
  for (const part of section.type === 'carousel' ? section.slides : [section]) {
    toLocalizedText(part.title, owner);
    if ('text' in part) {
      toLocalizedText(part.text, owner);
    }
    if ('link' in part) {
      toLocalizedText(part.link.label, owner);
      checkId(part.link.target, part.link.targetId, knownIds, owner);
    }
  }
}

function checkId(
  kind: HomeLinkEntity['target'],
  id: string,
  knownIds: KnownIds,
  owner: string,
): void {
  if (!knownIds[kind].has(id)) {
    throw new Error(`${owner} refers to a ${kind} that does not exist: "${id}".`);
  }
}
