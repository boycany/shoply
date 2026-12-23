/** Display names for variant option keys. Keys are English in the data (see docs/data-model.md). */
export const OPTION_LABELS: Readonly<Record<string, string>> = {
  color: $localize`:@@option.color:顏色`,
  capacity: $localize`:@@option.capacity:容量`,
  size: $localize`:@@option.size:尺寸`,
  connectivity: $localize`:@@option.connectivity:連線方式`,
  height: $localize`:@@option.height:高度`,
};

/** The display name of an option key, or the key itself when it has none. */
export function optionLabel(key: string): string {
  return OPTION_LABELS[key] ?? key;
}
