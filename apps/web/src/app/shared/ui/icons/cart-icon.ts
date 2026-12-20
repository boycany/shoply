import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * "shopping--cart" from Carbon Design System icons (@carbon/icons 11.94.0, 16px).
 * Copyright IBM Corp. 2016, 2023. Licensed under the Apache-2.0 license.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  selector: 'app-cart-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="10" cy="28" r="2" />
      <circle cx="24" cy="28" r="2" />
      <path
        d="M28,7H5.82L5,2.8A1,1,0,0,0,4,2H0V4H3.18L7,23.2A1,1,0,0,0,8,24H26V22H8.82L8,18H26a1,1,0,0,0,1-.78l2-9A1,1,0,0,0,28,7Zm-2.8,9H7.62L6.22,9H26.75Z"
      />
    </svg>
  `,
})
export class CartIcon {}
