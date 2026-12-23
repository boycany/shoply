import type { Expression } from 'mongoose';

import { matchCategoryIds } from '../categories/match-categories.js';
import type { CategoryEntity } from '../categories/schemas/category.schema.js';

/** One word of the keyword, ready to be matched against products. */
export interface SearchTerm {
  /** Matches the word anywhere in a text, ignoring case. */
  pattern: RegExp;
  /** Categories whose name contains the word, with their descendants. */
  categoryIds: string[];
}

/**
 * How much a match in each field counts. Name and brand describe the product itself; the
 * category describes its kind; a description may mention a word only in passing.
 */
export const FIELD_SCORES = { name: 4, brand: 3, category: 2, description: 1 } as const;

/**
 * Makes user input safe inside a regular expression. Without it "Buds+" would not find
 * "Buds+", "(" would be a syntax error, and a hostile pattern could keep the database busy.
 */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The words of a keyword, without repeats: "Nova 耳機 nova" → ["Nova", "耳機"]. */
export function splitTerms(q: string): string[] {
  const seen = new Set<string>();
  return q.split(/\s+/).filter((word) => {
    const key = word.toLowerCase();
    if (word === '' || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function buildSearchTerms(q: string, categories: CategoryEntity[]): SearchTerm[] {
  return splitTerms(q).map((word) => ({
    pattern: new RegExp(escapeRegExp(word), 'i'),
    categoryIds: matchCategoryIds(categories, word),
  }));
}

/**
 * An aggregation expression for how well a product matches the keyword: each word scores its
 * best field only (so repeating a word in the description gains nothing), and the words add
 * up. Products with the same score are ordered by sales. See ADR 0019.
 */
export function buildRelevanceScore(terms: SearchTerm[]): Expression {
  return { $add: terms.map(termScore) };
}

/** $switch takes the first branch that matches, so the branches go from best to worst. */
function termScore({ pattern, categoryIds }: SearchTerm): Expression {
  return {
    $switch: {
      branches: [
        {
          case: { $regexMatch: { input: '$name.zh-Hant', regex: pattern } },
          then: FIELD_SCORES.name,
        },
        { case: { $regexMatch: { input: '$brand', regex: pattern } }, then: FIELD_SCORES.brand },
        { case: { $in: ['$categoryId', categoryIds] }, then: FIELD_SCORES.category },
        {
          case: { $regexMatch: { input: '$description.zh-Hant', regex: pattern } },
          then: FIELD_SCORES.description,
        },
      ],
      default: 0,
    },
  };
}
