import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuantitySelect } from './quantity-select';

describe('QuantitySelect', () => {
  let fixture: ComponentFixture<QuantitySelect>;
  let host: HTMLElement;

  function render(value: number, max: number, disabled = false): void {
    fixture = TestBed.createComponent(QuantitySelect);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('max', max);
    fixture.componentRef.setInput('disabled', disabled);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function select(): HTMLSelectElement {
    return host.querySelector('select') as HTMLSelectElement;
  }

  function optionValues(): string[] {
    return Array.from(select().options).map((option) => option.value);
  }

  it('is labelled and lists 1 to the maximum', () => {
    render(1, 3);

    expect(select().getAttribute('aria-label')).toBe('數量');
    expect(optionValues()).toEqual(['1', '2', '3']);
  });

  it('shows the current value as selected', () => {
    render(2, 3);

    expect(select().value).toBe('2');
  });

  it('shows a value above the maximum, which cannot be picked again', () => {
    render(5, 3);

    expect(select().value).toBe('5');
    expect(select().selectedOptions[0].disabled).toBe(true);

    fixture.componentRef.setInput('value', 3);
    fixture.detectChanges();
    expect(optionValues()).toEqual(['1', '2', '3']);
    expect(select().value).toBe('3');
  });

  it('reports the chosen quantity as a number', () => {
    render(1, 3);

    select().value = '3';
    select().dispatchEvent(new Event('change'));

    expect(fixture.componentInstance.value()).toBe(3);
  });

  it('follows a new maximum', () => {
    render(1, 5);

    fixture.componentRef.setInput('max', 2);
    fixture.detectChanges();

    expect(optionValues()).toEqual(['1', '2']);
  });

  it('still lists 1 when nothing can be bought', () => {
    render(1, 0);

    expect(optionValues()).toEqual(['1']);
  });

  it('can be disabled', () => {
    render(1, 3, true);

    expect(select().disabled).toBe(true);
  });
});
