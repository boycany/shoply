import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LoadError } from '../../shared/ui/load-error/load-error';
import { HomeStore } from '../../stores/home.store';
import { HomeSkeleton } from './home-skeleton';
import { ProductRow } from './product-row';

/** Which sections there are, and in which order, is up to the API (ADR 0022). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSkeleton, LoadError, ProductRow],
  selector: 'app-home-page',
  template: `
    <main class="bg-white">
      <!-- The design starts with a picture; this heading gives the page its name for screen readers -->
      <h1 class="sr-only" i18n="@@home.heading">Shoply 首頁</h1>

      @switch (home.homeState()) {
        @case ('ready') {
          @for (section of home.sections(); track section.id) {
            <!-- A type this version does not know yet is left out -->
            @switch (section.type) {
              @case ('product-row') {
                <app-product-row [title]="section.title" [products]="section.products" />
              }
            }
          }
        }
        @case ('loading') {
          <app-home-skeleton />
        }
        @case ('error') {
          <app-load-error [headingLevel]="2" (retry)="home.reload()" />
        }
      }
    </main>
  `,
})
export class HomePage {
  protected readonly home = inject(HomeStore);
}
