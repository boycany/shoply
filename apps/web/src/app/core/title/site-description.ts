import { EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/**
 * The text a search engine may show below the title. Not in index.html, because both languages
 * are built from the same one, and @angular/localize does not translate it.
 */
export function provideSiteDescription(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(Meta).updateTag({
      name: 'description',
      content: $localize`:@@common.siteDescription:在 Shoply 選購 3C 家電、美妝保養與居家生活用品。`,
    });
  });
}
