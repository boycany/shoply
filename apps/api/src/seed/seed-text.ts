import type { LocalizedText } from '../localization/localized-text.schema.js';

/** Text in both languages, or a string for what reads the same in both, e.g. "128GB". */
export type SeedText = LocalizedText | string;

const CHINESE = /\p{Script=Han}/u;

/** Shorter than writing the object out: text('曜石黑', 'Obsidian Black'). */
export function text(zhHant: string, en: string): LocalizedText {
  return { 'zh-Hant': zhHant, en };
}

/** Fills in both languages, or throws when a translation is missing. */
export function toLocalizedText(value: SeedText, owner: string): LocalizedText {
  const localized = typeof value === 'string' ? text(value, value) : value;

  if (localized['zh-Hant'].trim() === '' || localized.en.trim() === '') {
    throw new Error(`${owner} has an empty translation.`);
  }
  if (CHINESE.test(localized.en)) {
    throw new Error(`${owner} has Chinese text in English: "${localized.en}".`);
  }
  return localized;
}
