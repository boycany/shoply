import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "menu" from Carbon Design System icons (@carbon/icons 11.94.0, 16px).
 * Copyright IBM Corp. 2016, 2023. Licensed under the Apache-2.0 license.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  selector: 'app-menu-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 12H14V13H2z" />
      <path d="M2 9H14V10H2z" />
      <path d="M2 6H14V7H2z" />
      <path d="M2 3H14V4H2z" />
    </svg>
  `,
})
export class MenuIcon {}
