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

  /** Called by the router at the end of every navigation, with the route's fixed title. */
  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.title.setTitle(formatTitle(this.buildTitle(snapshot)));
  }

  /** For pages that only know their title after loading data. */
  setPageTitle(pageTitle: string): void {
    this.title.setTitle(formatTitle(pageTitle));
  }
}

function formatTitle(pageTitle: string | undefined): string {
  return pageTitle ? `${pageTitle} | Shoply` : 'Shoply';
}
