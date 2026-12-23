import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { MAX_QUERY_LENGTH } from '@shoply/shared-types';

import { SearchIcon } from '../icons/search-icon';

/** Goes to the search results of what was typed: /search?q=…. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SearchIcon],
  selector: 'app-search-box',
  templateUrl: './search-box.html',
})
export class SearchBox {
  /** Puts the cursor in the box as soon as it appears; for a box the user has just opened. */
  readonly autoFocus = input(false, { transform: booleanAttribute });
  /** A search was submitted, even one for the results already on the screen. */
  readonly searched = output();

  protected readonly maxLength = MAX_QUERY_LENGTH;

  private readonly router = inject(Router);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)),
  );

  /** The keyword of the results on the screen, or '' on any other page. */
  private readonly currentKeyword = computed(() => {
    this.navigationEnd();
    const url = this.router.parseUrl(this.router.url);
    const isSearchPage = url.root.children['primary']?.segments[0]?.path === 'search';
    return isSearchPage ? (url.queryParamMap.get('q') ?? '') : '';
  });

  /** What is in the box: follows the URL (e.g. the back button) until the user types. */
  protected readonly text = linkedSignal(() => this.currentKeyword());

  constructor() {
    afterNextRender(() => {
      if (this.autoFocus()) {
        this.field().nativeElement.focus();
      }
    });
  }

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  protected onSubmit(event: Event): void {
    // Without this the browser would submit the form itself and reload the page.
    event.preventDefault();

    const keyword = this.text().trim();
    if (keyword === '') {
      this.field().nativeElement.focus();
      return;
    }

    void this.router.navigate(['/search'], { queryParams: { q: keyword } });
    this.searched.emit();
  }
}
