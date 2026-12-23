import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';

import { routes } from './app.routes';
import { httpErrorLoggingInterceptor } from './core/http/http-error-logging.interceptor';
import { ShoplyTitleStrategy } from './core/title/shoply-title-strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // A new page starts at the top; the back button returns to where the user was.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // useExisting, not useClass: the router and the pages must share one instance.
    { provide: TitleStrategy, useExisting: ShoplyTitleStrategy },
    // The error log is a development aid; production builds do not register it.
    provideHttpClient(withInterceptors(isDevMode() ? [httpErrorLoggingInterceptor] : [])),
  ],
};
