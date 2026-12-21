import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { optionLabel } from './option-labels';
import type { OptionGroup, SelectedOptions } from './variant-selection';

export interface OptionSelection {
  key: string;
  value: string;
}

/**
 * One radio group per option key. Presentational only: it shows the rows it is given and
 * reports what the user picks; the page decides what happens next.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-variant-selector',
  templateUrl: './variant-selector.html',
})
export class VariantSelector {
  readonly groups = input.required<OptionGroup[]>();
  readonly selected = input.required<SelectedOptions>();

  readonly optionSelected = output<OptionSelection>();

  protected readonly optionLabel = optionLabel;
}
