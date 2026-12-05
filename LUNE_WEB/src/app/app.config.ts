import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideBrnCalendarI18n } from '@spartan-ng/brain/calendar';
import { provideUtcDateAdapter } from '@spartan-ng/brain/date-time';
import { authInterceptor } from '@core/auth/auth.interceptor';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { provideImages } from '@core/image/image-loader';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideSpartanHlm(),
    provideImages(),
    provideUtcDateAdapter(),
    provideBrnCalendarI18n({
      firstDayOfWeek: () => 1,
      formatHeader: (month, year) =>
        new Date(Date.UTC(year, month)).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }),
    }),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
  ],
};
