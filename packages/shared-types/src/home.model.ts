import type { Product } from './product.model.js';

/**
 * One part of the home page. `GET /home` returns them in the order to show them; the frontend
 * picks a component by `type`, and TypeScript narrows the other fields by it.
 */
export type HomeSection =
  | CarouselSection
  | ProductRowSection
  | PromoSection
  | RecentlyViewedSection
  | RecommendationsSection;

export interface CarouselSection {
  id: string;
  type: 'carousel';
  slides: CarouselSlide[];
}

export interface CarouselSlide {
  id: string;
  title: string;
  text: string;
  imageUrl: string;
  link: HomeLink;
}

export interface ProductRowSection {
  id: string;
  type: 'product-row';
  title: string;
  /** Never empty: a row without products is left out. */
  products: Product[];
}

export interface PromoSection {
  id: string;
  type: 'promo';
  title: string;
  text: string;
  imageUrl: string;
  link: HomeLink;
}

/** Only says where it goes: which products were viewed is known by the browser alone. */
export interface RecentlyViewedSection {
  id: string;
  type: 'recently-viewed';
  title: string;
}

/** Only says where it goes: the products come page by page from `GET /products`. */
export interface RecommendationsSection {
  id: string;
  type: 'recommendations';
  title: string;
}

/** Names the target instead of a URL: which URL a category has is up to the frontend. */
export interface HomeLink {
  label: string;
  target: 'category' | 'product';
  targetId: string;
}
