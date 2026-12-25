import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
} from '@angular/core';

import { NearViewport } from '../../shared/directives/near-viewport';
import { Button } from '../../shared/ui/button/button';
import { ProductCard } from '../../shared/ui/product-card/product-card';
import {
  RECOMMENDATIONS_PAGE_SIZE,
  RecommendationsStore,
} from '../../stores/recommendations.store';

/** On large screens; the two per row of small ones fit into it. */
const CARDS_PER_ROW = 4;

/** The product wall: loads by itself a few times while scrolling, then with a button. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block px-6 py-12 lg:px-20 lg:py-20' },
  imports: [Button, NearViewport, ProductCard],
  selector: 'app-recommendations',
  templateUrl: './recommendations.html',
})
export class Recommendations {
  readonly title = input.required<string>();
  /** IDs of products that are on the page already, in the rows above. */
  readonly exclude = input<ReadonlySet<string>>(new Set());

  protected readonly store = inject(RecommendationsStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /**
   * Leaving products out breaks up the last row. While there are more to come, the few that do
   * not fill a row wait for the next ones.
   */
  protected readonly products = computed(() => {
    const products = this.store.products().filter(({ id }) => !this.exclude().has(id));
    return this.store.hasMore()
      ? products.slice(0, products.length - (products.length % CARDS_PER_ROW))
      : products;
  });
  protected readonly skeletonCards = Array.from(
    { length: RECOMMENDATIONS_PAGE_SIZE },
    (_, index) => index,
  );

  /** How many products there were when the button was pressed; null when nobody is waiting. */
  private readonly countBefore = signal<number | null>(null);

  /** Also while the products it asked for are on their way, so the button keeps the focus. */
  protected readonly hasButton = computed(
    () => this.store.waitsForUser() || (this.countBefore() !== null && this.store.isLoading()),
  );

  constructor() {
    effect(() => {
      const count = this.products().length;
      const before = untracked(this.countBefore);
      if (before !== null && count > before) {
        this.countBefore.set(null);
        this.focusProduct(before);
      }
    });
  }

  protected loadMore(): void {
    if (this.store.isLoading()) {
      return;
    }
    this.countBefore.set(this.products().length);
    this.store.loadMore();
  }

  /**
   * The button is now below the new products. Whoever uses the keyboard goes on with the first
   * new one instead of having to go back up.
   */
  private focusProduct(index: number): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelectorAll<HTMLElement>('app-product-card a')
          [index]?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }
}
