import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartIcon } from '../../../shared/ui/icons/cart-icon';
import { MenuIcon } from '../../../shared/ui/icons/menu-icon';
import { SearchIcon } from '../../../shared/ui/icons/search-icon';
import { SearchBox } from '../../../shared/ui/search-box/search-box';
import { CategoriesStore } from '../../../stores/categories.store';
import { CategoryMegaMenu } from './category-mega-menu';
import { CategoryMenuStore } from './category-menu.store';
import { MobileCategoryMenu } from './mobile-category-menu';
import { MobileMenuStore } from './mobile-menu.store';
import { MobileSearchStore } from './mobile-search.store';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'closeAndFocusTrigger()',
  },
  imports: [
    RouterLink,
    CartIcon,
    CategoryMegaMenu,
    MenuIcon,
    MobileCategoryMenu,
    SearchBox,
    SearchIcon,
  ],
  providers: [CategoryMenuStore, MobileMenuStore, MobileSearchStore],
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header {
  protected readonly categoriesStore = inject(CategoriesStore);

  /** The category navigation together with its open panel. */
  private readonly menuArea = viewChild.required<ElementRef<HTMLElement>>('menuArea');

  /** Open/close state of the mega menu; this component only translates DOM events. */
  protected readonly menu = inject(CategoryMenuStore);

  /** The full-screen category menu on small screens; see MobileCategoryMenu. */
  protected readonly mobileMenu = inject(MobileMenuStore);

  /** The search box on small screens, behind the magnifier button. */
  protected readonly mobileSearch = inject(MobileSearchStore);
  private readonly searchButton = viewChild.required<ElementRef<HTMLButtonElement>>('searchButton');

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

  protected closeSearchAndFocusButton(): void {
    this.mobileSearch.close();
    this.searchButton().nativeElement.focus();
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
