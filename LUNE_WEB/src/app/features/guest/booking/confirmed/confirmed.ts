import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BookingResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideCheck,
  lucideCircleCheck,
  lucideCopy,
  lucideInfo,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-confirmed',
  imports: [DatePipe, RouterLink, NgIcon, HlmAlertImports, HlmButton],
  providers: [
    provideIcons({ lucideArrowRight, lucideCheck, lucideCircleCheck, lucideCopy, lucideInfo }),
  ],
  templateUrl: './confirmed.html',
})
export default class Confirmed {
  readonly code = input.required<string>();

  protected readonly booking = httpResource<BookingResponse>(
    () => `/api/bookings/code/${encodeURIComponent(this.code())}`,
  );

  protected readonly errorMessage = computed(() => {
    const error = this.booking.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly copied = signal(false);

  protected async copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.copied.set(false);
    }
  }
}
