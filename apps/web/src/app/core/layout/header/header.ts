import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartIcon } from '../../../shared/ui/icons/cart-icon';
import { MenuIcon } from '../../../shared/ui/icons/menu-icon';
import { SearchIcon } from '../../../shared/ui/icons/search-icon';
import { CartStore } from '../../../stores/cart.store';
import { CategoriesStore } from '../../../stores/categories.store';
import { CategoryMegaMenu } from './category-mega-menu';
import { CategoryMenuStore } from './category-menu.store';
import { LanguageMenu } from './language-menu';
import { MobileCategoryMenu } from './mobile-category-menu';
import { MobileMenuStore } from './mobile-menu.store';
import { SearchPanel } from './search-panel';
import { SearchPanelStore } from './search-panel.store';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Stays at the top while the page scrolls. On the host, not on <header>: a sticky element only
    // sticks within its parent, and the host is exactly as high as <header>.
    class: 'sticky top-0 z-20 block',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'closeAndFocusTrigger()',
  },
  imports: [
    CartIcon,
    CategoryMegaMenu,
    LanguageMenu,
    MenuIcon,
    MobileCategoryMenu,
    RouterLink,
    SearchIcon,
    SearchPanel,
  ],
  providers: [CategoryMenuStore, MobileMenuStore, SearchPanelStore],
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header {
  protected readonly categoriesStore = inject(CategoriesStore);
  protected readonly cart = inject(CartStore);

  /** The category navigation together with its open panel. */
  private readonly menuArea = viewChild.required<ElementRef<HTMLElement>>('menuArea');

  /** Open/close state of the mega menu; this component only translates DOM events. */
  protected readonly menu = inject(CategoryMenuStore);

  /** The full-screen category menu on small screens; see MobileCategoryMenu. */
  protected readonly mobileMenu = inject(MobileMenuStore);

  /** The panel behind the magnifier button; see SearchPanel. */
  protected readonly searchPanel = inject(SearchPanelStore);

  protected triggerId(categoryId: string): string {
    return `category-trigger-${categoryId}`;
  }

  protected panelId(categoryId: string): string {
    return `category-panel-${categoryId}`;
  }

  /** `detail` is 0 when a button is activated from the keyboard, the click count otherwise. */
  protected onTriggerClick(categoryId: string, event: MouseEvent): void {
    if (event.detail === 0) {
      this.menu.toggle(categoryId);
    } else {
      this.menu.open(categoryId);
    }
  }

  /** Escape or the panel's close button: close and return focus to the button that opened it. */
  protected closeAndFocusTrigger(): void {
    const id = this.menu.expandedCategoryId();
    if (id === null) {
      return;
    }

    this.menu.close();
    this.menuArea()
      .nativeElement.querySelector<HTMLButtonElement>(`#${this.triggerId(id)}`)
      ?.focus();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.menu.expandedCategoryId() === null) {
      return;
    }

    if (!this.menuArea().nativeElement.contains(event.target as Node)) {
      this.menu.close();
    }
  }

  /**
   * Close when keyboard focus moves outside the menu. A null relatedTarget (e.g. clicking blank
   * space inside the panel) is left to onDocumentClick, which knows where the click landed.
   */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && !this.menuArea().nativeElement.contains(next)) {
      this.menu.close();
    }
  }
}
