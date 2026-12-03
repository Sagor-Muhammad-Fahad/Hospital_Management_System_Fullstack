/** A translation bundle: nested key/value dictionaries per language. */
export type Dict = { [key: string]: string | Dict };

export interface I18nBundle {
  en: Dict;
  bn: Dict;
}

export type Lang = 'en' | 'bn';

/** Deep-merges several bundles into one. */
export function mergeBundles(...bundles: I18nBundle[]): I18nBundle {
  const out: I18nBundle = { en: {}, bn: {} };
  for (const b of bundles) {
    deepMerge(out.en, b.en);
    deepMerge(out.bn, b.bn);
  }
  return out;
}

function deepMerge(target: Dict, src: Dict): void {
  for (const [k, v] of Object.entries(src)) {
    if (typeof v === 'object' && v !== null) {
      if (typeof target[k] !== 'object') target[k] = {};
      deepMerge(target[k] as Dict, v);
    } else {
      target[k] = v;
    }
  }
}
