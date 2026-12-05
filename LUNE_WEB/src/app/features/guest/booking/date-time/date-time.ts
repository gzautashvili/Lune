import { DatePipe, formatDate } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { AvailabilitySlot } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideArrowRight, lucideCalendar } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { BookingDraft, addDays, dayStart, toUtcIso, utcDate } from '../booking-draft';
import { BookingStepper, ChangeEyebrow } from '../booking-stepper';
import { BookingBar, BookingSummary } from '../booking-summary';

const QUICK_DAYS = 7;
const DINNER_FROM_HOUR = 16;

interface SlotGroup {
  label: string;
  slots: AvailabilitySlot[];
}

@Component({
  selector: 'app-date-time',
  imports: [
    DatePipe,
    RouterLink,
    NgIcon,
    HlmButton,
    HlmCard,
    HlmInput,
    HlmToggleGroupImports,
    BookingStepper,
    ChangeEyebrow,
    BookingSummary,
    BookingBar,
  ],
  providers: [provideIcons({ lucideArrowLeft, lucideArrowRight, lucideCalendar })],
  templateUrl: './date-time.html',
})
export default class DateTime {
  protected readonly draft = inject(BookingDraft);
  protected readonly restaurant = inject(RestaurantService);
  private readonly router = inject(Router);

  private readonly today = utcDate(new Date());

  protected readonly partySizes = computed(() => {
    const max = this.restaurant.settings.value()?.maxGuests ?? 0;
    return Array.from({ length: max }, (_, i) => i + 1);
  });

  protected readonly lastDate = computed(() => {
    const maxDays = this.restaurant.settings.value()?.maxDaysAhead;
    return maxDays === undefined ? null : addDays(this.today, maxDays);
  });

  protected readonly quickDates = computed(() => {
    const last = this.lastDate();
    if (!last) return [];
    return Array.from({ length: QUICK_DAYS }, (_, i) => addDays(this.today, i))
      .filter((date) => date <= last)
      .map((date, i) => ({
        value: date,
        moment: dayStart(date),
        label: i === 0 ? 'Today' : formatDate(dayStart(date), 'EEE d', 'en-US', 'UTC'),
      }));
  });

  protected readonly otherDateOpen = signal(false);
  protected readonly showOtherDate = computed(
    () =>
      this.otherDateOpen() ||
      (this.quickDates().length > 0 &&
        !this.quickDates().some((d) => d.value === this.draft.date())),
  );
  private readonly otherDateInput = viewChild<ElementRef<HTMLInputElement>>('otherDate');

  protected readonly availability = httpResource<AvailabilitySlot[]>(() => {
    const exceptBookingId = this.draft.exceptBookingId();
    return {
      url: '/api/bookings/availability',
      params: {
        date: this.draft.date(),
        guests: this.draft.guests(),
        ...(exceptBookingId && { exceptBookingId }),
      },
    };
  });

  protected readonly slotGroups = computed<SlotGroup[]>(() => {
    const slots = (this.availability.value() ?? [])
      .filter((slot) => slot.freeTables > 0)
      .map((slot) => ({ ...slot, startsAt: toUtcIso(slot.startsAt) }));
    const isDinner = (slot: AvailabilitySlot) =>
      new Date(slot.startsAt).getUTCHours() >= DINNER_FROM_HOUR;
    return [
      { label: 'Lunch', slots: slots.filter((slot) => !isDinner(slot)) },
      { label: 'Dinner', slots: slots.filter(isDinner) },
    ].filter((group) => group.slots.length > 0);
  });

  protected readonly availabilityError = computed(() => {
    const error = this.availability.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly barText = computed(() => {
    const date = formatDate(this.draft.day(), 'EEE, d MMM', 'en-US', 'UTC');
    const startsAt = this.draft.startsAt();
    const time = startsAt ? ` · ${formatDate(startsAt, 'HH:mm', 'en-US', 'UTC')}` : '';
    const guests = this.draft.guests();
    return `${date}${time} · ${guests} ${guests === 1 ? 'guest' : 'guests'}`;
  });

  protected selectGuests(value: unknown): void {
    if (typeof value === 'number') this.draft.guests.set(value);
  }

  protected selectDate(value: unknown): void {
    if (typeof value === 'string') {
      this.otherDateOpen.set(false);
      this.draft.date.set(value);
    }
  }

  protected selectTime(value: unknown): void {
    if (typeof value === 'string') this.draft.startsAt.set(value);
  }

  protected openOtherDate(): void {
    this.otherDateOpen.set(true);
    setTimeout(() => this.otherDateInput()?.nativeElement.focus());
  }

  protected pickOtherDate(value: string): void {
    const last = this.lastDate();
    if (value && value >= this.today && (!last || value <= last)) this.draft.date.set(value);
  }

  protected continue(): void {
    if (this.draft.startsAt()) void this.router.navigate([this.draft.basePath(), 'table']);
  }
}
