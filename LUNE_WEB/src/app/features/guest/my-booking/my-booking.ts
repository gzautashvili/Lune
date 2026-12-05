import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormField, form, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import type { BookingResponse } from '@core/api/api.types';
import { errorMessage } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleAlert,
  lucideCircleCheck,
  lucideInfo,
  lucidePencil,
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
import { BOOKING_CODE_PATTERN, normalizeBookingCode, validBookingCode } from '@shared/booking-code';
import { EmptyState } from '@shared/empty-state/empty-state';
import { FieldError } from '@shared/field-error/field-error';
import { PluralPipe } from '@shared/plural';
import { StatusBadge } from '@shared/status-badge/status-badge';
import { firstValueFrom } from 'rxjs';
import { BookingStatusNote } from './booking-status-note';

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
    FieldError,
    PluralPipe,
    BookingStatusNote,
  ],
  providers: [
    provideIcons({
      lucideCircleAlert,
      lucideCircleCheck,
      lucideInfo,
      lucidePencil,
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
    const code = normalizeBookingCode(this.code());
    return BOOKING_CODE_PATTERN.test(code) ? code : null;
  });

  private readonly findModel = linkedSignal(() => ({ code: this.code() ?? '' }));
  protected readonly findForm = form(this.findModel, (path) => validBookingCode(path.code));

  protected readonly booking = httpResource<BookingResponse>(() => {
    const code = this.normalizedCode();
    return code ? `/api/bookings/code/${encodeURIComponent(code)}` : undefined;
  });

  protected readonly notFound = computed(() => {
    const code = this.normalizedCode();
    if (!code) return normalizeBookingCode(this.code()) || null;
    const error = this.booking.error();
    return error instanceof HttpErrorResponse && error.status === 404 ? code : null;
  });

  protected readonly showNotFoundHint = computed(
    () =>
      this.notFound() !== null && normalizeBookingCode(this.findModel().code) === this.notFound(),
  );

  protected readonly loadError = computed(() =>
    this.notFound() ? null : errorMessage(this.booking.error()),
  );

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
      const code = normalizeBookingCode(f().value().code);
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
      toast.success('Your booking is cancelled.');
    } catch (e) {
      this.cancelError.set(errorMessage(e));
    } finally {
      close();
      this.booking.reload();
      this.cancelling.set(false);
    }
  }
}
