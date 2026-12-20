import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { CategoryNode } from '../../../stores/category-tree';

/** Panel listing the subcategories of one root category. Opening and closing is up to the parent. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [RouterLink],
  selector: 'app-category-mega-menu',
  templateUrl: './category-mega-menu.html',
})
export class CategoryMegaMenu {
  readonly category = input.required<CategoryNode>();
}
