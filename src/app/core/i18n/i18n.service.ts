import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SupportedLocale, Translations } from './i18n.models';
import { en } from './translations/en';
import { ru } from './translations/ru';

const STORAGE_KEY = 'lemon-code:locale';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly dictionaries: Record<SupportedLocale, Translations> = { ru, en };

  private readonly initial = this.resolveInitialLocale();
  private readonly localeSubject = new BehaviorSubject<SupportedLocale>(this.initial);

  readonly locale$: Observable<SupportedLocale> = this.localeSubject.asObservable();
  readonly localeSignal = signal<SupportedLocale>(this.initial);

  constructor() {
    this.apply(this.initial);
  }

  get currentLocale(): SupportedLocale {
    return this.localeSubject.value;
  }

  setLocale(locale: SupportedLocale): void {
    if (this.localeSubject.value === locale) return;
    this.localeSubject.next(locale);
    this.localeSignal.set(locale);
    this.apply(locale);
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      /* ignore */
    }
  }

  toggleLocale(): void {
    this.setLocale(this.currentLocale === 'ru' ? 'en' : 'ru');
  }

  t(path: string, params?: Record<string, string | number>): string {
    const locale = this.localeSubject.value;
    let value = this.lookup(this.dictionaries[locale], path);

    if (value === undefined && locale !== 'en') {
      value = this.lookup(this.dictionaries.en, path);
    }

    if (value === undefined) {
      return path;
    }

    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replaceAll(`{{${k}}}`, String(v));
      }
    }

    return value;
  }

  private apply(locale: SupportedLocale): void {
    if (this.document.documentElement) {
      this.document.documentElement.lang = locale;
    }
  }

  private lookup(obj: unknown, path: string): string | undefined {
    const segments = path.split('.');
    let curr: any = obj;
    for (const seg of segments) {
      if (curr === null || curr === undefined || typeof curr !== 'object') {
        return undefined;
      }
      curr = curr[seg];
    }
    return typeof curr === 'string' ? curr : undefined;
  }

  private resolveInitialLocale(): SupportedLocale {
    const fromUrl =
      new URLSearchParams(this.document.defaultView?.location?.search ?? '').get('lang') ||
      new URLSearchParams(this.document.defaultView?.location?.search ?? '').get('locale');
    if (fromUrl === 'ru' || fromUrl === 'en') return fromUrl;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ru' || saved === 'en') return saved;
    } catch {
      /* ignore */
    }

    const browserLang = this.document.defaultView?.navigator?.language?.toLowerCase() ?? '';
    if (browserLang.startsWith('ru')) return 'ru';

    return 'ru';
  }
}
