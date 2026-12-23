import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

import { DEFAULT_LOCALE, LOCALES, type Locale } from '@shoply/shared-types';

/**
 * Reads the `locale` query parameter: `@Query('locale', ParseLocalePipe) locale: Locale`.
 * Missing or empty means Traditional Chinese; a language Shoply does not have is a 400.
 */
@Injectable()
export class ParseLocalePipe implements PipeTransform<unknown, Locale> {
  transform(value: unknown): Locale {
    if (value === undefined || value === '') {
      return DEFAULT_LOCALE;
    }
    // Also catches a parameter given twice, which Express turns into an array.
    if (!isLocale(value)) {
      throw new BadRequestException(`"locale" must be one of: ${LOCALES.join(', ')}.`);
    }
    return value;
  }
}

function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}
