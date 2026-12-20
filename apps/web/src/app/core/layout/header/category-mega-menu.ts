import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CloseIcon } from '../../../shared/ui/icons/close-icon';
import type { CategoryNode } from '../../../stores/category-tree';

/** Panel listing the subcategories of one root category. Opening and closing is up to the parent. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [RouterLink, CloseIcon],
  selector: 'app-category-mega-menu',
  templateUrl: './category-mega-menu.html',
})
export class CategoryMegaMenu {
  readonly category = input.required<CategoryNode>();

  /** The close button was pressed; the parent decides how to close (and where focus goes). */
  readonly closeRequested = output<void>();
}
