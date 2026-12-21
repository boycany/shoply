import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { OptionGroup, SelectedOptions } from './variant-selection';
import { VariantSelector, type OptionSelection } from './variant-selector';

const GROUPS: OptionGroup[] = [
  {
    key: 'color',
    choices: [
      { value: '曜石黑', status: 'available' },
      { value: '珍珠白', status: 'soldOut' },
    ],
  },
  {
    key: 'capacity',
    choices: [
      { value: '128GB', status: 'available' },
      { value: '256GB', status: 'available' },
    ],
  },
];

describe('VariantSelector', () => {
  let fixture: ComponentFixture<VariantSelector>;
  let host: HTMLElement;

  function render(groups: OptionGroup[], selected: SelectedOptions = {}): void {
    fixture = TestBed.createComponent(VariantSelector);
    fixture.componentRef.setInput('groups', groups);
    fixture.componentRef.setInput('selected', selected);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function radio(value: string): HTMLInputElement {
    const input = host.querySelector<HTMLInputElement>(`input[value="${value}"]`);
    if (!input) {
      throw new Error(`No choice "${value}"`);
    }
    return input;
  }

  it('renders each option as a labelled radio group showing the current value', () => {
    render(GROUPS, { color: '曜石黑' });

    const legends = Array.from(host.querySelectorAll('fieldset legend')).map((legend) =>
      legend.textContent?.replace(/\s+/g, ''),
    );
    expect(legends).toEqual(['顏色：曜石黑', '容量']);
  });

  it('checks the selected values', () => {
    render(GROUPS, { color: '曜石黑', capacity: '256GB' });

    expect(radio('曜石黑').checked).toBe(true);
    expect(radio('256GB').checked).toBe(true);
    expect(radio('128GB').checked).toBe(false);
  });

  it('keeps a sold-out value selectable and tells screen readers it is sold out', () => {
    render(GROUPS);

    expect(radio('珍珠白').disabled).toBe(false);
    expect(radio('珍珠白').closest('label')?.querySelector('span.sr-only')?.textContent).toBe(
      '已售完',
    );
    expect(radio('曜石黑').closest('label')?.querySelector('span.sr-only')).toBeNull();
  });

  it('reports the picked value', () => {
    render(GROUPS, { color: '曜石黑', capacity: '128GB' });
    const picked: OptionSelection[] = [];
    fixture.componentInstance.optionSelected.subscribe((selection) => picked.push(selection));

    radio('256GB').click();

    expect(picked).toEqual([{ key: 'capacity', value: '256GB' }]);
  });

  it('falls back to the key for an option without a display name', () => {
    render([{ key: 'flavor', choices: [{ value: '原味', status: 'available' }] }]);

    expect(host.querySelector('legend')?.textContent?.trim()).toBe('flavor');
  });

  it('renders nothing for a product without options', () => {
    render([]);

    expect(host.querySelector('fieldset')).toBeNull();
  });
});
