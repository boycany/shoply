import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartIcon } from '../../../shared/ui/icons/cart-icon';
import { CategoriesStore } from '../../../stores/categories.store';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CartIcon],
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header {
  protected readonly categoriesStore = inject(CategoriesStore);
}
