import type { CarouselSlide, HomeLink, HomeSection, Locale } from '@shoply/shared-types';

import { toProduct } from '../products/product.mapper.js';
import type { LeanProduct } from '../products/products.service.js';
import type {
  CarouselSlideEntity,
  HomeLinkEntity,
  HomeSectionEntity,
} from './schemas/home-page.schema.js';

/**
 * One section as the API shows it: with `id`, and the text in one language.
 * @param products of a product row; the other types have none.
 */
export function toHomeSection(
  section: HomeSectionEntity,
  products: LeanProduct[],
  locale: Locale,
): HomeSection {
  const id = section._id;

  // Field by field, not `...section`: how a row finds its products stays inside the API.
  switch (section.type) {
    case 'carousel':
      return {
        id,
        type: section.type,
        slides: section.slides.map((slide) => toSlide(slide, locale)),
      };
    case 'product-row':
      return {
        id,
        type: section.type,
        title: section.title[locale],
        products: products.map((product) => toProduct(product, locale)),
      };
    case 'promo':
      return {
        id,
        type: section.type,
        title: section.title[locale],
        text: section.text[locale],
        imageUrl: section.imageUrl,
        link: toLink(section.link, locale),
      };
    case 'recently-viewed':
    case 'recommendations':
      return { id, type: section.type, title: section.title[locale] };
  }
}

function toSlide(slide: CarouselSlideEntity, locale: Locale): CarouselSlide {
  return {
    id: slide._id,
    title: slide.title[locale],
    text: slide.text[locale],
    imageUrl: slide.imageUrl,
    link: toLink(slide.link, locale),
  };
}

function toLink(link: HomeLinkEntity, locale: Locale): HomeLink {
  return { label: link.label[locale], target: link.target, targetId: link.targetId };
}
