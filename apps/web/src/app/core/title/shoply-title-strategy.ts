import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Formats every browser tab title as "[page title] | Shoply".
 *
 * Routes set a fixed `title` that is shown as soon as navigation ends. Pages whose title
 * depends on loaded data (such as a product name) call setPageTitle() once the data arrives,
 * so the title never needs its own request and never holds up navigation.
 */
@Injectable({ providedIn: 'root' })
export class ShoplyTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  /** The current URL without its query, and the title its page has set, if any. */
  private path = '';
  private pageTitle: string | undefined;

  /**
   * Called by the router at the end of every navigation, with the route's fixed title. When only
   * the query changed (another page or sort of the same list), the title the page set stays: its
   * data is the same, so the page would not set it again.
   */
  override updateTitle(snapshot: RouterStateSnapshot): void {
    const path = snapshot.url.split(/[?#]/)[0];
    if (path !== this.path) {
      this.path = path;
      this.pageTitle = undefined;
    }
    this.title.setTitle(formatTitle(this.pageTitle ?? this.buildTitle(snapshot)));
  }

  /** For pages that only know their title after loading data. */
  setPageTitle(pageTitle: string): void {
    this.pageTitle = pageTitle;
    this.title.setTitle(formatTitle(pageTitle));
  }
}

function formatTitle(pageTitle: string | undefined): string {
  return pageTitle ? `${pageTitle} | Shoply` : 'Shoply';
}
