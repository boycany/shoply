import { buildCategories } from '../seed/categories.seed.js';
import {
  buildRelevanceScore,
  buildSearchTerms,
  escapeRegExp,
  FIELD_SCORES,
  splitTerms,
  wordPattern,
} from './product-search.js';

describe('escapeRegExp', () => {
  it.each(['Buds+', '(限定版)', '.', '[a-z]', '^a$', 'a|b', 'a\\b', 'a{2}', '*', '?'])(
    'makes "%s" match itself literally',
    (text) => {
      expect(new RegExp(`^${escapeRegExp(text)}$`).test(text)).toBe(true);
    },
  );

  it('stops special characters from matching anything else', () => {
    expect(new RegExp(escapeRegExp('.')).test('耳機')).toBe(false);
    expect(new RegExp(escapeRegExp('a|b')).test('a')).toBe(false);
  });
});

describe('splitTerms', () => {
  it('splits on any run of spaces, including full-width ones', () => {
    expect(splitTerms('Nova  耳機\u3000降噪')).toEqual(['Nova', '耳機', '降噪']);
  });

  it('drops repeated words, ignoring case', () => {
    expect(splitTerms('Nova 耳機 nova')).toEqual(['Nova', '耳機']);
  });

  it('has no terms when there are only spaces', () => {
    expect(splitTerms('  ')).toEqual([]);
  });
});

describe('wordPattern', () => {
  it.each([
    ['耳機', '降噪無線耳機'],
    ['pan', 'Nonstick Frying Pan'],
    ['head', 'Over-Ear Headphones'],
    ['ear', 'Over-Ear Headphones'],
    ['C', '維他命C精華液'],
    ['pans', 'Milk Pan'],
    ['Headphones', 'Headphones'],
    ['glass', 'Glass'],
    ['+', 'Nova Buds+'],
  ])('finds "%s" in "%s"', (word, text) => {
    expect(wordPattern(word).test(text)).toBe(true);
  });

  it.each([
    ['pan', 'Made in Japan'],
    ['phone', 'Wireless Headphones'],
    ['11', 'Model 2011'],
    ['glass', 'Glaring'],
  ])('does not find "%s" in the middle of a word: "%s"', (word, text) => {
    expect(wordPattern(word).test(text)).toBe(false);
  });
});

describe('buildSearchTerms', () => {
  it('gives each word its own pattern and matching categories', () => {
    const terms = buildSearchTerms('Hana 鍋具', buildCategories());

    expect(terms).toEqual([
      { pattern: /(?<![a-z0-9])Hana/i, categoryIds: [] },
      { pattern: /鍋具/i, categoryIds: ['c-cookware'] },
    ]);
  });

  it('escapes the word in the pattern', () => {
    const [{ pattern }] = buildSearchTerms('Buds+', []);

    expect(pattern.test('Nova Buds+ 真無線耳機')).toBe(true);
    expect(pattern.test('Nova Budsss')).toBe(false);
  });
});

describe('buildRelevanceScore', () => {
  function inEitherLanguage(field: string, regex: RegExp) {
    return {
      $or: [
        { $regexMatch: { input: `$${field}.zh-Hant`, regex } },
        { $regexMatch: { input: `$${field}.en`, regex } },
      ],
    };
  }

  it('scores a word by its best field, from name down to description', () => {
    const pattern = /耳機/i;

    expect(buildRelevanceScore([{ pattern, categoryIds: ['c-earphone'] }])).toEqual({
      $add: [
        {
          $switch: {
            branches: [
              { case: inEitherLanguage('name', pattern), then: 4 },
              { case: { $regexMatch: { input: '$brand', regex: pattern } }, then: 3 },
              { case: { $in: ['$categoryId', ['c-earphone']] }, then: 2 },
              { case: inEitherLanguage('description', pattern), then: 1 },
            ],
            default: 0,
          },
        },
      ],
    });
  });

  it('adds up one score per word', () => {
    const score = buildRelevanceScore(buildSearchTerms('Nova 耳機', []));

    expect(score).toHaveProperty('$add.length', 2);
  });

  it('ranks the fields name, brand, category, description', () => {
    const { name, brand, category, description } = FIELD_SCORES;

    expect(name).toBeGreaterThan(brand);
    expect(brand).toBeGreaterThan(category);
    expect(category).toBeGreaterThan(description);
    expect(description).toBeGreaterThan(0);
  });
});
