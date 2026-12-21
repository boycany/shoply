import type { Variant } from '@shoply/shared-types';

/** Chosen value per option key, the same shape as `Variant.options`, e.g. { color: '曜石黑' }. */
export type SelectedOptions = Readonly<Record<string, string>>;

export type OptionStatus = 'available' | 'soldOut';

export interface OptionChoice {
  value: string;
  status: OptionStatus;
}

/** One row of the selector, e.g. key "color" with its choices. */
export interface OptionGroup {
  key: string;
  choices: OptionChoice[];
}

/**
 * Builds the selector rows. Groups follow the order their keys first appear in the variants,
 * and choices the order their values first appear.
 *
 * Groups are ordered: the first group always lists every value, and each later group lists only
 * the values that exist together with the selections in the groups before it. A combination
 * that does not exist is left out; one that exists but has no stock is marked "soldOut".
 */
export function buildOptionGroups(
  variants: readonly Variant[],
  selected: SelectedOptions,
): OptionGroup[] {
  const keys = optionKeys(variants);

  return keys.map((key, index) => {
    const earlierKeys = keys.slice(0, index);
    const candidates = variants.filter((variant) => matches(variant, selected, earlierKeys));

    const choices: OptionChoice[] = [];
    for (const variant of candidates) {
      const value = variant.options[key];
      if (value === undefined) {
        continue;
      }

      let choice = choices.find((existing) => existing.value === value);
      if (!choice) {
        choice = { value, status: 'soldOut' };
        choices.push(choice);
      }
      // One variant in stock is enough to make the value available.
      if (variant.stock > 0) {
        choice.status = 'available';
      }
    }

    return { key, choices };
  });
}

/**
 * Selects a value, sold out or not. A selection in a later group that no longer exists with it is
 * replaced by that group's first available value (or its first value when all are sold out), so
 * the selection stays complete. Sold-out selections are kept, so the user sees they are sold out.
 */
export function selectOption(
  variants: readonly Variant[],
  selected: SelectedOptions,
  key: string,
  value: string,
): SelectedOptions {
  const keys = optionKeys(variants);
  const next: Record<string, string> = { ...selected, [key]: value };

  for (const laterKey of keys.slice(keys.indexOf(key) + 1)) {
    const current = next[laterKey];
    if (current === undefined) {
      continue;
    }

    // Recomputed each time: a group's choices depend on the selections before it.
    const choices =
      buildOptionGroups(variants, next).find((group) => group.key === laterKey)?.choices ?? [];
    if (choices.some((choice) => choice.value === current)) {
      continue;
    }

    const replacement = choices.find((choice) => choice.status === 'available') ?? choices.at(0);
    if (replacement) {
      next[laterKey] = replacement.value;
    } else {
      delete next[laterKey];
    }
  }

  return next;
}

/** The variant matching a complete selection; undefined while any group is still unselected. */
export function findVariant(
  variants: readonly Variant[],
  selected: SelectedOptions,
): Variant | undefined {
  const keys = optionKeys(variants);
  if (keys.some((key) => selected[key] === undefined)) {
    return undefined;
  }

  return variants.find((variant) => keys.every((key) => variant.options[key] === selected[key]));
}

/** Preselects the first variant in stock, or the first variant when every one is sold out. */
export function initialSelection(variants: readonly Variant[]): SelectedOptions {
  const preselected = variants.find((variant) => variant.stock > 0) ?? variants.at(0);
  return preselected ? { ...preselected.options } : {};
}

function optionKeys(variants: readonly Variant[]): string[] {
  const keys: string[] = [];
  for (const variant of variants) {
    for (const key of Object.keys(variant.options)) {
      if (!keys.includes(key)) {
        keys.push(key);
      }
    }
  }
  return keys;
}

/** Whether the variant agrees with every selected value among the given keys. */
function matches(variant: Variant, selected: SelectedOptions, keys: readonly string[]): boolean {
  return keys.every((key) => selected[key] === undefined || variant.options[key] === selected[key]);
}
