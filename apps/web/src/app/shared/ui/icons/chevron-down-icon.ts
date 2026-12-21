import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "chevron--down" from Carbon Design System icons (@carbon/icons 11.94.0, 16px).
 * Copyright IBM Corp. 2016, 2023. Licensed under the Apache-2.0 license.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  selector: 'app-chevron-down-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 11 3 6 3.7 5.3 8 9.6 12.3 5.3 13 6z" />
    </svg>
  `,
})
export class ChevronDownIcon {}
