import { DatePipe, NgTemplateOutlet, formatDate } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { AvailabilitySlot } from '@core/api/api.types';
import { errorMessage } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { DatePicker } from '@shared/date-picker/date-picker';
import { PluralPipe, plural } from '@shared/plural';
import { addDays, dayStart, toUtcIso, utcDate } from '@core/time/utc';
import { BookingDraft } from '../booking-draft';
import { BookingBar } from '../booking-bar';
import { BookingHeader } from '../booking-header';
import { BookingSummary } from '../booking-summary';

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
    NgTemplateOutlet,
    NgIcon,
    HlmButton,
    HlmCard,
    HlmToggleGroupImports,
    DatePicker,
    PluralPipe,
    BookingHeader,
    BookingSummary,
    BookingBar,
  ],
  providers: [provideIcons({ lucideArrowRight })],
  templateUrl: './date-time.html',
})
export default class DateTime {
  protected readonly draft = inject(BookingDraft);
  protected readonly restaurant = inject(RestaurantService);
  private readonly router = inject(Router);

  protected readonly today = utcDate(new Date());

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

  protected readonly isOtherDate = computed(
    () =>
      this.quickDates().length > 0 && !this.quickDates().some((d) => d.value === this.draft.date()),
  );

  protected readonly bookingWindowHint = computed(() => {
    const maxDays = this.restaurant.settings.value()?.maxDaysAhead;
    return maxDays === undefined ? '' : `Book up to ${maxDays} days ahead`;
  });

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

  protected readonly availabilityError = computed(() => errorMessage(this.availability.error()));

  protected readonly barText = computed(() => {
    const date = formatDate(this.draft.day(), 'EEE, d MMM', 'en-US', 'UTC');
    const startsAt = this.draft.startsAt();
    const time = startsAt ? ` · ${formatDate(startsAt, 'HH:mm', 'en-US', 'UTC')}` : '';
    return `${date}${time} · ${plural(this.draft.guests(), 'guest')}`;
  });

  protected selectGuests(value: unknown): void {
    if (typeof value === 'number') this.draft.guests.set(value);
  }

  protected selectDate(value: unknown): void {
    if (typeof value === 'string') this.draft.date.set(value);
  }

  protected selectTime(value: unknown): void {
    if (typeof value === 'string') this.draft.startsAt.set(value);
  }

  protected pickOtherDate(value: string | null): void {
    if (value) this.draft.date.set(value);
  }

  protected continue(): void {
    if (this.draft.startsAt()) void this.router.navigate([this.draft.basePath(), 'table']);
  }
}
