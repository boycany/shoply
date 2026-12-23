import { BadRequestException } from '@nestjs/common';

import { LOCALES } from '@shoply/shared-types';

import { ParseLocalePipe } from './parse-locale.pipe.js';

describe('ParseLocalePipe', () => {
  const pipe = new ParseLocalePipe();

  it.each(LOCALES)('accepts %s', (locale) => {
    expect(pipe.transform(locale)).toBe(locale);
  });

  it.each([undefined, ''])('uses Traditional Chinese for %j', (value) => {
    expect(pipe.transform(value)).toBe('zh-Hant');
  });

  it.each([['fr'], ['EN'], ['zh-TW'], [['en', 'en']]])('rejects %j', (value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });
});
