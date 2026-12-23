import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink, type Params } from '@angular/router';

import { ChevronDownIcon } from '../icons/chevron-down-icon';
import { pageItems } from './page-items';

/**
 * Links to the pages of a list, kept in the URL as `?page=`. Real links, so opening one in a
 * new tab, bookmarking it and the back button all work. Renders nothing for a single page.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChevronDownIcon, RouterLink],
  selector: 'app-pagination',
  templateUrl: './pagination.html',
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();

  protected readonly items = computed(() => pageItems(this.page(), this.pageCount()));

  protected pageLabel(page: number): string {
    return $localize`:@@pagination.page:第 ${page}:page: 頁`;
  }

  /** Page 1 has no `page` parameter, so the first page has one URL, not two. */
  protected queryParams(page: number): Params {
    return { page: page === 1 ? null : page };
  }
}
