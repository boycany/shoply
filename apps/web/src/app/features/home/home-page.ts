import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Placeholder until the real home page is built. The links are written out by hand, for manual
 * testing.
 */
const SAMPLE_PRODUCTS = [
  { id: 'p001', name: 'Nova X5' },
  { id: 'p002', name: 'Nova Tab 11' },
  { id: 'p003', name: 'AirBeat' },
  { id: 'p004', name: 'BoomCube' },
] as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  selector: 'app-home-page',
  template: `
    <main class="px-7 py-12 lg:px-20">
      <h1 class="font-display text-h2 text-primary-dark" i18n="@@common.home">首頁</h1>
      <ul class="mt-6 space-y-2">
        @for (product of products; track product.id) {
          <li>
            <a [routerLink]="['/products', product.id]" class="text-body-md text-primary underline">
              {{ product.name }}
            </a>
          </li>
        }
      </ul>
    </main>
  `,
})
export class HomePage {
  protected readonly products = SAMPLE_PRODUCTS;
}
