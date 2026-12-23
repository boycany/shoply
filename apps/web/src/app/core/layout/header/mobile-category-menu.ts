import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ChevronDownIcon } from '../../../shared/ui/icons/chevron-down-icon';
import { CloseIcon } from '../../../shared/ui/icons/close-icon';
import { CategoriesStore } from '../../../stores/categories.store';
import { MobileMenuStore } from './mobile-menu.store';

/**
 * The mobile category menu: a drawer from the right, one level of categories at a time.
 *
 * It is a native modal <dialog>: the browser keeps focus inside it, makes the page behind it
 * inert, closes it on Escape and gives focus back to the menu button when it closes.
 * State lives in MobileMenuStore (provided by Header); this component handles the DOM.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChevronDownIcon, CloseIcon, RouterLink],
  selector: 'app-mobile-category-menu',
  templateUrl: './mobile-category-menu.html',
})
export class MobileCategoryMenu {
  protected readonly menu = inject(MobileMenuStore);
  protected readonly categories = inject(CategoriesStore);

  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  constructor() {
    // After rendering, so the dialog's content exists when showModal() moves focus into it.
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      const isOpen = this.menu.isOpen();
      if (isOpen && !dialog.open) {
        dialog.showModal();
      } else if (!isOpen && dialog.open) {
        dialog.close();
      }
    });
  }

  protected itemId(categoryId: string): string {
    return `mobile-category-${categoryId}`;
  }

  /** The level's buttons are replaced, so focus the new heading, which also announces it. */
  protected drillInto(categoryId: string): void {
    this.menu.drillInto(categoryId);
    afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Back to the level above, with focus on the category the user came from. */
  protected back(): void {
    const from = this.menu.current()?.id;
    this.menu.back();
    afterNextRender(
      () => {
        if (from) {
          this.dialog()
            .nativeElement.querySelector<HTMLElement>(`#${this.itemId(from)}`)
            ?.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** The dialog fills the drawer, so a click on the dialog element itself is on the backdrop. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.menu.close();
    }
  }
}
