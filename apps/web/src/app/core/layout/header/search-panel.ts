import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { CloseIcon } from '../../../shared/ui/icons/close-icon';
import { SearchBox } from '../../../shared/ui/search-box/search-box';
import { SearchPanelStore } from './search-panel.store';
import { showModal } from './show-modal';
import { SUGGESTED_KEYWORDS } from './suggested-keywords';

/**
 * The search box with suggested keywords, in a panel that unrolls from the top over the header:
 * as tall as its content on large screens, the whole screen on small ones.
 *
 * A native modal <dialog>, like MobileCategoryMenu: the browser keeps focus inside it, makes the
 * page behind it inert, closes it on Escape and gives focus back to the magnifier button.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CloseIcon, RouterLink, SearchBox],
  selector: 'app-search-panel',
  templateUrl: './search-panel.html',
})
export class SearchPanel {
  protected readonly panel = inject(SearchPanelStore);
  protected readonly keywords = SUGGESTED_KEYWORDS;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // After rendering, so the search box exists when showModal() moves focus to it.
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      const isOpen = this.panel.isOpen();
      if (isOpen && !dialog.open) {
        showModal(dialog);
      } else if (!isOpen && dialog.open) {
        dialog.close();
      }
    });
  }

  /** The content fills the dialog, so a click on the dialog element itself is on the backdrop. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.panel.close();
    }
  }
}
