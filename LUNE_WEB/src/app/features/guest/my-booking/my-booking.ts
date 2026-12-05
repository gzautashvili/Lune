import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormField, form, pattern, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import type { BookingResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideCircleAlert,
  lucideCircleCheck,
  lucideInfo,
  lucidePencil,
  lucideStar,
  lucideTicket,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { BOOKING_CODE_PATTERN } from '@shared/booking-code';
import { EmptyState } from '@shared/empty-state/empty-state';
import { StatusBadge } from '@shared/status-badge/status-badge';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-my-booking',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    FormField,
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmAlertDialogImports,
    HlmButton,
    HlmCard,
    HlmInput,
    HlmLabel,
    HlmSeparator,
    StatusBadge,
    EmptyState,
  ],
  providers: [
    provideIcons({
      lucideCalendar,
      lucideCircleAlert,
      lucideCircleCheck,
      lucideInfo,
      lucidePencil,
      lucideStar,
      lucideTicket,
      lucideX,
    }),
  ],
  templateUrl: './my-booking.html',
})
export default class MyBooking {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly restaurant = inject(RestaurantService);

  readonly code = input<string>();

  private readonly normalizedCode = computed(() => {
    const code = this.code()?.trim().toUpperCase() ?? '';
    return BOOKING_CODE_PATTERN.test(code) ? code : null;
  });

  private readonly findModel = linkedSignal(() => ({ code: this.code() ?? '' }));
  protected readonly findForm = form(this.findModel, (path) => {
    required(path.code, { message: 'Enter your booking code.' });
    pattern(path.code, BOOKING_CODE_PATTERN, { message: 'Booking codes look like LN-G5FW.' });
  });

  protected readonly booking = httpResource<BookingResponse>(() => {
    const code = this.normalizedCode();
    return code ? `/api/bookings/code/${encodeURIComponent(code)}` : undefined;
  });

  protected readonly notFound = computed(() => {
    const error = this.booking.error();
    return error instanceof HttpErrorResponse && error.status === 404
      ? this.normalizedCode()
      : null;
  });

  protected readonly showNotFoundHint = computed(
    () =>
      this.notFound() !== null && this.findModel().code.trim().toUpperCase() === this.notFound(),
  );

  protected readonly loadError = computed(() => {
    const error = this.booking.error();
    if (!error || this.notFound()) return null;
    return {
      title: 'The booking couldn’t be loaded',
      message: problemMessage(toProblemDetails(error)),
    };
  });

  protected readonly deadline = computed(() => {
    const booking = this.booking.value();
    const hours = this.restaurant.settings.value()?.changeDeadlineHours;
    if (!booking || hours === undefined) return null;
    return new Date(new Date(booking.startsAt).getTime() - hours * 3_600_000).toISOString();
  });

  protected readonly canChange = computed(() => {
    const deadline = this.deadline();
    return (
      this.booking.value()?.status === 'Confirmed' &&
      deadline !== null &&
      Date.now() < new Date(deadline).getTime()
    );
  });

  protected readonly changed = signal(
    this.router.currentNavigation()?.extras.state?.['changed'] === true,
  );
  protected readonly cancelling = signal(false);
  protected readonly cancelError = signal<string | null>(null);

  protected async find(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.findForm, async (f) => {
      const code = f().value().code.trim().toUpperCase();
      this.changed.set(false);
      await this.router.navigate([], { queryParams: { code } });
      return undefined;
    });
  }

  protected async cancel(close: () => void): Promise<void> {
    const booking = this.booking.value();
    if (!booking || this.cancelling()) return;
    this.cancelling.set(true);
    this.cancelError.set(null);
    this.changed.set(false);
    try {
      await firstValueFrom(
        this.http.post(`/api/bookings/code/${encodeURIComponent(booking.code)}/cancel`, null),
      );
      close();
      toast.success('Your booking is cancelled.');
      this.booking.reload();
    } catch (e) {
      close();
      this.cancelError.set(problemMessage(toProblemDetails(e)));
      this.booking.reload();
    } finally {
      this.cancelling.set(false);
    }
  }

  protected guestsLabel(guests: number): string {
    return `${guests} ${guests === 1 ? 'guest' : 'guests'}`;
  }
}
