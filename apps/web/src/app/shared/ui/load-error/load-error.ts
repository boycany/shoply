import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Button } from '../button/button';
import { RefreshPictogram } from '../pictograms/refresh-pictogram';

/**
 * Shown in place of a page's main content, or of a part of it, when its data failed to load.
 * It only reports the retry click; the page decides what to reload.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-center px-6 py-20 text-center', role: 'alert' },
  imports: [Button, RefreshPictogram],
  selector: 'app-load-error',
  template: `
    <app-refresh-pictogram class="text-primary" />
    @if (headingLevel() === 1) {
      <h1 class="mt-6 font-display text-h3 text-primary-dark">{{ heading() }}</h1>
    } @else {
      <h2 class="mt-6 font-display text-h3 text-primary-dark">{{ heading() }}</h2>
    }
    <p class="mt-3 max-w-sm text-body-md text-body">{{ message() }}</p>
    <button
      appButton
      type="button"
      variant="secondary"
      size="small"
      class="mt-8"
      (click)="retry.emit()"
      i18n="@@common.retry"
    >
      重試
    </button>
  `,
})
export class LoadError {
  readonly heading = input($localize`:@@loadError.heading:暫時無法載入`);
  /** 2 when the page already has an <h1> of its own. */
  readonly headingLevel = input<1 | 2>(1);
  readonly message = input(
    $localize`:@@loadError.message:可能是網路不穩，或伺服器忙碌中。請稍後再試一次。`,
  );
  readonly retry = output();
}
