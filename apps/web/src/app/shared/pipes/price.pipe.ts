import { formatCurrency } from '@angular/common';
import { inject, LOCALE_ID, Pipe, type PipeTransform } from '@angular/core';

/**
 * A price in New Taiwan dollars, without decimals: 24900 → "NT$24,900".
 *
 * The symbol is written out because it depends on the locale otherwise: CurrencyPipe shows
 * "NT$" in English but a bare "$" in Traditional Chinese. Shoply shows "NT$" in both.
 */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(amount: number): string {
    return formatCurrency(amount, this.locale, 'NT$', 'TWD', '1.0-0');
  }
}
