import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import type { Occasion, TableAvailability } from '@core/api/api.types';
import { RestaurantService } from '@core/restaurant/restaurant.service';

export interface GuestDetails {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  occasion: Occasion;
  note: string;
}

const EMPTY_DETAILS: GuestDetails = {
  guestName: '',
  guestPhone: '',
  guestEmail: '',
  occasion: 'None',
  note: '',
};

@Injectable()
export class BookingDraft {
  private readonly restaurant = inject(RestaurantService);

  readonly guests = signal(2);
  readonly date = signal(utcDate(new Date()));
  readonly day = computed(() => dayStart(this.date()));
  readonly startsAt = linkedSignal<{ date: string; guests: number }, string | null>({
    source: () => ({ date: this.date(), guests: this.guests() }),
    computation: () => null,
  });
  readonly table = linkedSignal<string | null, TableAvailability | null>({
    source: this.startsAt,
    computation: () => null,
  });
  readonly details = signal<GuestDetails>({ ...EMPTY_DETAILS });

  readonly endsAt = computed(() => {
    const startsAt = this.startsAt();
    const minutes = this.restaurant.settings.value()?.bookingDurationMinutes;
    if (!startsAt || !minutes) return null;
    return new Date(new Date(startsAt).getTime() + minutes * 60_000).toISOString();
  });

  reset(): void {
    this.guests.set(2);
    this.date.set(utcDate(new Date()));
    this.startsAt.set(null);
    this.details.set({ ...EMPTY_DETAILS });
  }
}

export function utcDate(moment: Date): string {
  return moment.toISOString().slice(0, 10);
}

export function dayStart(date: string): string {
  return `${date}T00:00:00Z`;
}

export function addDays(date: string, days: number): string {
  const moment = new Date(dayStart(date));
  moment.setUTCDate(moment.getUTCDate() + days);
  return utcDate(moment);
}

export function toUtcIso(moment: string): string {
  return new Date(moment).toISOString().replace('.000Z', 'Z');
}
