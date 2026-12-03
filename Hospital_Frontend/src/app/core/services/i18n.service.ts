import { Injectable, computed, signal } from '@angular/core';
import { ALL_TRANSLATIONS } from '../../i18n';
import { Dict, Lang } from '../../i18n/i18n.types';
import { translatePhraseToBangla } from '../../i18n/phrase-map';

const KEY = 'hms_lang';

/**
 * Lightweight English / বাংলা translation service.
 *
 * Usage in templates:   {{ 'patients.title' | t }}
 *                        {{ 'common.showing' | t: { count: 5 } }}
 * Usage in TS:           this.i18n.t('common.saved')
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>((localStorage.getItem(KEY) as Lang) || 'en');
  readonly isBangla = computed(() => this.lang() === 'bn');

  constructor() {
    this.apply(this.lang());
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem(KEY, lang);
    this.apply(lang);
  }

  toggle(): void {
    this.setLang(this.lang() === 'en' ? 'bn' : 'en');
  }

  /** Translate a dotted key or literal phrase. Falls back to English, then phrase map, then the key itself. */
  t(key: string, params?: Record<string, string | number | null | undefined>): string {
    const lang = this.lang();
    let value =
      this.lookup(ALL_TRANSLATIONS[lang], key) ?? this.lookup(ALL_TRANSLATIONS.en, key);
    if (value === undefined) {
      value = lang === 'bn' ? translatePhraseToBangla(key) : key;
    }
    if (!params) return value;
    return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, p) => String(params[p] ?? ''));
  }

  /** Translates arbitrary UI text or dynamic phrase when Bangla is active. */
  translateText(value: string | number | null | undefined): string {
    if (value === null || value === undefined) return '';
    const s = String(value);
    if (this.lang() !== 'bn') return s;
    return translatePhraseToBangla(s);
  }

  /** Converts western digits to Bangla digits when Bangla is active. */
  num(value: string | number | null | undefined): string {
    if (value === null || value === undefined) return '';
    const s = String(value);
    if (!this.isBangla()) return s;
    const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return s.replace(/\d/g, (d) => bn[+d]);
  }

  private lookup(dict: Dict, key: string): string | undefined {
    let cur: string | Dict | undefined = dict;
    for (const part of key.split('.')) {
      if (cur && typeof cur === 'object') cur = cur[part];
      else return undefined;
    }
    return typeof cur === 'string' ? cur : undefined;
  }

  private apply(lang: Lang): void {
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.documentElement.classList.toggle('lang-bn', lang === 'bn');
  }
}
