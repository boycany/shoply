import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "close" from Carbon Design System icons (@carbon/icons 11.94.0, 16px).
 * Copyright IBM Corp. 2016, 2023. Licensed under the Apache-2.0 license.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  selector: 'app-close-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M17.4141 16 24 9.4141 22.5859 8 16 14.5859 9.4143 8 8 9.4141 14.5859 16 8 22.5859 9.4143 24 16 17.4141 22.5859 24 24 22.5859 17.4141 16z"
      />
    </svg>
  `,
})
export class CloseIcon {}
