/**
 * The languages Shoply is available in, as BCP 47 codes. The same codes are used for
 * `<html lang>`, Angular's LOCALE_ID, the `locale` parameter of the API and the database.
 */
export const LOCALES = ['zh-Hant', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

/** What the API answers in when a request does not ask for a language. */
export const DEFAULT_LOCALE: Locale = 'zh-Hant';
