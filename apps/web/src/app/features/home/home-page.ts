import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Placeholder until stage 3 builds the real home page with product lists.
 * There is no product list API yet, so the links are written out by hand for manual testing.
 */
const SAMPLE_PRODUCTS = [
  { id: 'p001', name: 'Nova X5 智慧型手機' },
  { id: 'p002', name: 'Nova Tab 11 平板電腦' },
  { id: 'p003', name: 'AirBeat 降噪無線耳機' },
  { id: 'p004', name: 'BoomCube 藍牙喇叭' },
] as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  selector: 'app-home-page',
  template: `
    <main class="px-7 py-12 lg:px-20">
      <h1 class="font-display text-h2 text-primary-dark">首頁</h1>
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
