/**
 * Display names for variant option keys. Keys are English in the data (see docs/data-model.md);
 * this table becomes part of the translation files when multiple languages are added.
 */
export const OPTION_LABELS: Readonly<Record<string, string>> = {
  color: '顏色',
  capacity: '容量',
  size: '尺寸',
  connectivity: '連線方式',
  height: '高度',
};

/** The display name of an option key, or the key itself when it has none. */
export function optionLabel(key: string): string {
  return OPTION_LABELS[key] ?? key;
}
