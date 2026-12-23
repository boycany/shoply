import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Button } from '../button/button';

/**
 * The "nothing here" message: an oversized 404, a heading and a link home.
 * Used by the wildcard route, and by pages whose item does not exist (e.g. a product).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-center px-6 py-20 text-center' },
  imports: [Button, RouterLink],
  selector: 'app-not-found',
  template: `
    <!-- Decorative: the heading below says the same thing to screen readers -->
    <p aria-hidden="true" class="font-display text-display-sm text-primary-dark lg:text-display">
      4<span class="text-muted">0</span>4
    </p>
    <h1 class="mt-6 font-display text-h3 text-primary-dark">{{ heading() }}</h1>
    <p class="mt-3 max-w-sm text-body-md text-body">{{ message() }}</p>
    <a appButton routerLink="/" class="mt-8" i18n="@@notFound.home">回首頁</a>
  `,
})
export class NotFound {
  readonly heading = input($localize`:@@notFound.heading:找不到這個頁面`);
  readonly message = input($localize`:@@notFound.message:網址可能有誤，或這個頁面已經不存在了。`);
}
