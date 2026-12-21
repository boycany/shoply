import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A small outlined label for promotions, e.g. "省 NT$2,000". The text is projected in. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block border border-primary px-2 py-1 text-body-sm text-primary' },
  selector: 'app-badge',
  template: '<ng-content />',
})
export class Badge {}
