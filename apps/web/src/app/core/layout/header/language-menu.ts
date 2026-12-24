import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  LOCALE_ID,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import type { Locale } from '@shoply/shared-types';

import { ChevronDownIcon } from '../../../shared/ui/icons/chevron-down-icon';

interface Language {
  locale: Locale;
  /** Shown on the button in the header. */
  code: string;
  name: string;
  /** Where the site in this language starts; matches `subPath` in angular.json. */
  root: string;
}

const LANGUAGES: readonly Language[] = [
  { locale: 'zh-Hant', code: 'CH', name: $localize`:@@language.chinese:中文`, root: '' },
  { locale: 'en', code: 'EN', name: $localize`:@@language.english:英文`, root: '/en' },
];

/**
 * The language button in the header, with a drop-down list of the languages. Another language
 * opens the same page, keeping the query (keyword, sort and page).
 *
 * The choices are ordinary links rather than routerLinks: each language is a build of its own,
 * so the browser has to load the other one. The dev server runs one language at a time, so there
 * the link leads to a page that does not exist; `npm run preview` serves both.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative inline-flex',
    '(document:click)': 'onDocumentClick($event)',
    '(focusout)': 'onFocusOut($event)',
    '(keydown.escape)': 'closeAndFocusButton()',
  },
  imports: [ChevronDownIcon],
  selector: 'app-language-menu',
  templateUrl: './language-menu.html',
})
export class LanguageMenu {
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)),
  );

  /** Closed again on every new page. */
  protected readonly isOpen = linkedSignal({
    source: this.navigationEnd,
    computation: () => false,
  });

  /** The language of this build; Chinese in unit tests, which have no locale of their own. */
  protected readonly current = currentLanguage(inject(LOCALE_ID));

  protected readonly choices = computed(() => {
    // The router's URL leaves out the language, which is part of the base href.
    this.navigationEnd();
    return LANGUAGES.map((language) => ({ ...language, href: language.root + this.router.url }));
  });

  protected toggle(): void {
    this.isOpen.update((isOpen) => !isOpen);
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  protected closeAndFocusButton(): void {
    if (this.isOpen()) {
      this.close();
      this.button().nativeElement.focus();
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.contains(event.target)) {
      this.close();
    }
  }

  /** A null relatedTarget (e.g. clicking the title) is left to onDocumentClick. */
  protected onFocusOut(event: FocusEvent): void {
    if (event.relatedTarget !== null && !this.contains(event.relatedTarget)) {
      this.close();
    }
  }

  private contains(target: EventTarget | null): boolean {
    return target instanceof Node && this.host.nativeElement.contains(target);
  }
}

function currentLanguage(localeId: string): Language {
  return LANGUAGES.find((language) => language.locale === localeId) ?? LANGUAGES[0];
}
