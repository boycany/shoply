import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "star--filled" from Carbon Design System icons (@carbon/icons 11.94.0, 16px).
 * Copyright IBM Corp. 2016, 2023. Licensed under the Apache-2.0 license.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  selector: 'app-star-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8,1L5.7,5.6L0.6,6.3l3.7,3.6L3.5,15L8,12.6l4.6,2.4l-0.9-5.1l3.7-3.6l-5.1-0.7L8,1z" />
    </svg>
  `,
})
export class StarIcon {}
