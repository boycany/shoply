import { registerLocaleData } from '@angular/common';
import localeZhHant from '@angular/common/locales/zh-Hant';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { PricePipe } from './price.pipe';

registerLocaleData(localeZhHant);

describe('PricePipe', () => {
  function format(amount: number, locale: string): string {
    TestBed.configureTestingModule({
      providers: [PricePipe, { provide: LOCALE_ID, useValue: locale }],
    });
    return TestBed.inject(PricePipe).transform(amount);
  }

  it.each(['zh-Hant', 'en'])('shows NT$ and thousands separators in %s', (locale) => {
    expect(format(24900, locale)).toBe('NT$24,900');
  });

  it('rounds to whole dollars', () => {
    expect(format(99.6, 'en')).toBe('NT$100');
  });
});
