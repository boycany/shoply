import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LoadError } from '../../shared/ui/load-error/load-error';
import { HomeStore } from '../../stores/home.store';
import { HomeCarousel } from './home-carousel';
import { HomePromo } from './home-promo';
import { HomeSkeleton } from './home-skeleton';
import { ProductRow } from './product-row';
import { RecentlyViewed } from './recently-viewed';
import { Recommendations } from './recommendations';

/** Which sections there are, and in which order, is up to the API (ADR 0022). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HomeCarousel,
    HomePromo,
    HomeSkeleton,
    LoadError,
    ProductRow,
    RecentlyViewed,
    Recommendations,
  ],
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
              @case ('carousel') {
                <app-home-carousel [slides]="section.slides" [priority]="$first" />
              }
              @case ('promo') {
                <app-home-promo [promo]="section" [priority]="$first" />
              }
              @case ('product-row') {
                <app-product-row
                  [title]="section.title"
                  [products]="section.products"
                  [priority]="$first"
                />
              }
              @case ('recently-viewed') {
                <app-recently-viewed [title]="section.title" />
              }
              @case ('recommendations') {
                <app-recommendations [title]="section.title" [exclude]="rowProductIds()" />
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

  /** The product wall leaves these out; the best sellers would come right at its start. */
  protected readonly rowProductIds = computed(
    () =>
      new Set(
        this.home
          .sections()
          .flatMap((section) => (section.type === 'product-row' ? section.products : []))
          .map(({ id }) => id),
      ),
  );
}
