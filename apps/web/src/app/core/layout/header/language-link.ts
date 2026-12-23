import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import type { Locale } from '@shoply/shared-types';

interface LanguageSite {
  locale: Locale;
  /** In the language itself, so people who cannot read the current one recognise it. */
  name: string;
  /** Where the site in this language starts; matches `subPath` in angular.json. */
  root: string;
}

const CHINESE: LanguageSite = { locale: 'zh-Hant', name: '繁體中文', root: '' };
const ENGLISH: LanguageSite = { locale: 'en', name: 'English', root: '/en' };

/**
 * Links to the same page in the other language, keeping the query (keyword, sort and page).
 *
 * An ordinary link rather than a routerLink: each language is a build of its own, so the browser
 * has to load the other one. The dev server runs one language at a time, so there the link leads
 * to a page that does not exist; `npm run preview` serves both.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.href]': 'href()',
    '[attr.hreflang]': 'other.locale',
    '[attr.lang]': 'other.locale',
  },
  selector: 'a[appLanguageLink]',
  template: '{{ other.name }}',
})
export class LanguageLink {
  protected readonly other = inject(LOCALE_ID) === ENGLISH.locale ? CHINESE : ENGLISH;

  private readonly router = inject(Router);
  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)),
  );

  /** The router's URL leaves out the language, which is part of the base href. */
  protected readonly href = computed(() => {
    this.navigationEnd();
    return `${this.other.root}${this.router.url}`;
  });
}
