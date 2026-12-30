import { existsSync } from 'node:fs';
import mongoose from 'mongoose';

import { HomePageSchema, type HomeSectionEntity } from '../home/schemas/home-page.schema.js';
import { buildCategories } from './categories.seed.js';
import { buildHomePage } from './home-page.seed.js';
import { buildProducts } from './products.seed.js';
import { text } from './seed-text.js';

describe('buildHomePage', () => {
  const title = text('標題', 'Title');
  const row = {
    _id: 'row',
    type: 'product-row',
    title,
    sort: 'newest',
    categoryId: null,
    limit: 4,
  } satisfies HomeSectionEntity;
  const promo = {
    _id: 'promo',
    type: 'promo',
    title,
    text: title,
    imageUrl: 'https://example.com/1.jpg',
    link: { label: title, target: 'product', targetId: 'p001' },
  } satisfies HomeSectionEntity;

  function build(...sections: HomeSectionEntity[]) {
    return buildHomePage(new Set(['c-3c']), new Set(['p001']), sections);
  }

  it('shows photos that exist', () => {
    const categoryIds = new Set(buildCategories().map(({ _id }) => _id));
    const productIds = new Set(buildProducts(categoryIds).map(({ _id }) => _id));
    const photos = JSON.stringify(buildHomePage(categoryIds, productIds)).match(/\/images\/[^"]+/g);

    expect(photos).toHaveLength(4);
    for (const photo of photos ?? []) {
      expect(existsSync(new URL(`../../../web/public${photo}`, import.meta.url)), photo).toBe(true);
    }
  });

  it('builds a page that fits the schema and the other seeds', () => {
    const categoryIds = new Set(buildCategories().map(({ _id }) => _id));
    const productIds = new Set(buildProducts(categoryIds).map(({ _id }) => _id));
    const page = buildHomePage(categoryIds, productIds);

    const HomePage = mongoose.model('HomePageSeedSpec', HomePageSchema);
    expect(new HomePage(page).validateSync()).toBeUndefined();
    expect(page.sections.map(({ type }) => type)).toEqual([
      'carousel',
      'product-row',
      'promo',
      'product-row',
      'recently-viewed',
      'recommendations',
    ]);
  });

  it('keeps the order of the sections', () => {
    expect(build(promo, row).sections).toEqual([promo, row]);
  });

  it('rejects a link to a product that does not exist', () => {
    const link = { ...promo.link, targetId: 'p999' };
    expect(() => build({ ...promo, link })).toThrow('a product that does not exist: "p999"');
  });

  it('checks the links of every slide', () => {
    const slide = { ...promo, _id: 'slide', link: { ...promo.link, targetId: 'p999' } };
    expect(() => build({ _id: 'top', type: 'carousel', slides: [slide] })).toThrow('"p999"');
  });

  it('rejects a row of a category that does not exist', () => {
    expect(() => build({ ...row, categoryId: 'c-x' })).toThrow(
      'a category that does not exist: "c-x"',
    );
  });

  it('rejects two sections with the same ID', () => {
    expect(() => build(row, row)).toThrow('Two home sections have the ID "row"');
  });

  it('rejects a missing translation', () => {
    expect(() => build({ ...row, title: text('標題', '標題') })).toThrow('Chinese text in English');
  });
});
