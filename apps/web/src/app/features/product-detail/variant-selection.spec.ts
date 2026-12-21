import type { Variant } from '@shoply/shared-types';

import {
  buildOptionGroups,
  findVariant,
  initialSelection,
  selectOption,
  type OptionGroup,
} from './variant-selection';

/** Same shape as seed product p001: white only comes in 128GB, and that one is sold out. */
const PHONE: Variant[] = [
  { sku: 'blk-128', options: { color: '曜石黑', capacity: '128GB' }, stock: 12 },
  { sku: 'blk-256', options: { color: '曜石黑', capacity: '256GB' }, price: 27900, stock: 5 },
  { sku: 'wht-128', options: { color: '珍珠白', capacity: '128GB' }, stock: 0 },
];

/** Every color comes in every size, all in stock. */
const SHIRT: Variant[] = [
  { sku: 'red-s', options: { color: '紅', size: 'S' }, stock: 1 },
  { sku: 'red-m', options: { color: '紅', size: 'M' }, stock: 1 },
  { sku: 'blue-s', options: { color: '藍', size: 'S' }, stock: 1 },
  { sku: 'blue-m', options: { color: '藍', size: 'M' }, stock: 1 },
];

/** "value:status" per group, to compare whole selector rows at a glance. */
function summary(groups: OptionGroup[]): Record<string, string[]> {
  return Object.fromEntries(
    groups.map((group) => [
      group.key,
      group.choices.map((choice) => `${choice.value}:${choice.status}`),
    ]),
  );
}

describe('buildOptionGroups', () => {
  it('orders groups and values by first appearance', () => {
    const groups = buildOptionGroups(PHONE, {});

    expect(groups.map((group) => group.key)).toEqual(['color', 'capacity']);
    expect(groups[0].choices.map((choice) => choice.value)).toEqual(['曜石黑', '珍珠白']);
  });

  it('marks a value sold out when every variant under it is out of stock', () => {
    expect(summary(buildOptionGroups(PHONE, {}))['color']).toEqual([
      '曜石黑:available',
      '珍珠白:soldOut',
    ]);
  });

  it('lists only the later values that exist with the earlier selection', () => {
    expect(summary(buildOptionGroups(PHONE, { color: '珍珠白' }))['capacity']).toEqual([
      '128GB:soldOut',
    ]);
    expect(summary(buildOptionGroups(PHONE, { color: '曜石黑' }))['capacity']).toEqual([
      '128GB:available',
      '256GB:available',
    ]);
  });

  it('always lists every value of the first group, whatever is selected later', () => {
    expect(summary(buildOptionGroups(PHONE, { capacity: '256GB' }))['color']).toEqual([
      '曜石黑:available',
      '珍珠白:soldOut',
    ]);
  });

  it('has no groups for a product without options', () => {
    expect(buildOptionGroups([{ sku: 'only', options: {}, stock: 1 }], {})).toEqual([]);
  });
});

describe('selectOption', () => {
  it('replaces a later selection that does not exist with the only value left', () => {
    const next = selectOption(PHONE, { color: '曜石黑', capacity: '256GB' }, 'color', '珍珠白');

    // 128GB is sold out, but it is the only capacity white comes in.
    expect(next).toEqual({ color: '珍珠白', capacity: '128GB' });
  });

  it('prefers an available value when replacing a later selection', () => {
    const shoes: Variant[] = [
      { sku: 'red-40', options: { color: '紅', size: '40' }, stock: 1 },
      { sku: 'blue-41', options: { color: '藍', size: '41' }, stock: 0 },
      { sku: 'blue-42', options: { color: '藍', size: '42' }, stock: 1 },
    ];

    const next = selectOption(shoes, { color: '紅', size: '40' }, 'color', '藍');

    expect(next).toEqual({ color: '藍', size: '42' });
  });

  it('keeps a later selection that is sold out with the new value', () => {
    const next = selectOption(PHONE, { color: '曜石黑', capacity: '128GB' }, 'color', '珍珠白');

    expect(next).toEqual({ color: '珍珠白', capacity: '128GB' });
  });

  it('keeps a later selection that is still available', () => {
    const next = selectOption(SHIRT, { color: '紅', size: 'M' }, 'color', '藍');

    expect(next).toEqual({ color: '藍', size: 'M' });
  });

  it('does not modify the given selection', () => {
    const selected = { color: '曜石黑', capacity: '256GB' };

    selectOption(PHONE, selected, 'color', '珍珠白');

    expect(selected).toEqual({ color: '曜石黑', capacity: '256GB' });
  });
});

describe('findVariant', () => {
  it('finds the variant for a complete selection', () => {
    expect(findVariant(PHONE, { color: '曜石黑', capacity: '256GB' })?.sku).toBe('blk-256');
  });

  it('returns undefined while a group is still unselected', () => {
    expect(findVariant(PHONE, { color: '曜石黑' })).toBeUndefined();
  });

  it('returns the only variant of a product without options', () => {
    const only: Variant = { sku: 'only', options: {}, stock: 1 };

    expect(findVariant([only], {})).toBe(only);
  });
});

describe('initialSelection', () => {
  it('preselects the first variant in stock', () => {
    const [blk128, blk256, wht128] = PHONE;

    expect(initialSelection([wht128, blk256, blk128])).toEqual({
      color: '曜石黑',
      capacity: '256GB',
    });
  });

  it('falls back to the first variant when every variant is sold out', () => {
    expect(initialSelection([PHONE[2]])).toEqual({ color: '珍珠白', capacity: '128GB' });
  });

  it('selects nothing when there are no variants', () => {
    expect(initialSelection([])).toEqual({});
  });
});
