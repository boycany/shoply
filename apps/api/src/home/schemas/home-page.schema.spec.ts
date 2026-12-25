import mongoose from 'mongoose';

import { text } from '../../seed/seed-text.js';
import { HOME_PAGE_ID, HomePageSchema } from './home-page.schema.js';

/** Checks documents without a database: Mongoose validates before it sends anything. */
const HomePage = mongoose.model('HomePageSchemaSpec', HomePageSchema);

function errorsOf(...sections: object[]): string[] {
  const error = new HomePage({ _id: HOME_PAGE_ID, sections }).validateSync();
  return Object.keys(error?.errors ?? {});
}

describe('HomePageSchema', () => {
  const title = text('標題', 'Title');
  const link = { label: text('看更多', 'More'), target: 'category', targetId: 'c-3c' };

  it('accepts every type of section', () => {
    const slide = { _id: 's1', title, text: title, imageUrl: 'https://example.com/1.jpg', link };

    expect(
      errorsOf(
        { _id: 'a', type: 'carousel', slides: [slide] },
        { _id: 'b', type: 'product-row', title, sort: 'newest', limit: 4 },
        { _id: 'c', type: 'promo', title, text: title, imageUrl: slide.imageUrl, link },
        { _id: 'd', type: 'recently-viewed', title },
        { _id: 'e', type: 'recommendations', title },
      ),
    ).toEqual([]);
  });

  it('checks each section by the rules of its own type', () => {
    expect(errorsOf({ _id: 'a', type: 'product-row', title })).toEqual([
      'sections.0.limit',
      'sections.0.sort',
    ]);
    expect(errorsOf({ _id: 'a', type: 'promo', title })).toEqual([
      'sections.0.link',
      'sections.0.imageUrl',
      'sections.0.text',
    ]);
  });

  it('keeps only the fields of the type', () => {
    const page = new HomePage({
      _id: HOME_PAGE_ID,
      sections: [{ _id: 'a', type: 'recommendations', title, slides: [] }],
    });

    expect(page.toObject().sections[0]).toEqual({ _id: 'a', type: 'recommendations', title });
  });

  it('rejects a type it does not know', () => {
    expect(errorsOf({ _id: 'a', type: 'video' })).toContain('sections.0.type');
  });

  it('rejects a link to something that is neither a category nor a product', () => {
    const section = { _id: 'a', type: 'promo', title, text: title, imageUrl: 'x' };

    expect(errorsOf({ ...section, link: { ...link, target: 'url' } })).toEqual([
      'sections.0.link.target',
    ]);
  });
});
