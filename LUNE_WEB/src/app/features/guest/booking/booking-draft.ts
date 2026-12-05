import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import type { BookingResponse, Occasion, TableAvailability } from '@core/api/api.types';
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

const SAVED_GUEST_KEY = 'lune.guest';

type SavedGuest = Pick<GuestDetails, 'guestName' | 'guestPhone' | 'guestEmail'>;

function readSavedGuest(): SavedGuest | null {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SAVED_GUEST_KEY) ?? 'null',
    ) as Partial<SavedGuest> | null;
    if (!saved) return null;
    return {
      guestName: typeof saved.guestName === 'string' ? saved.guestName : '',
      guestPhone: typeof saved.guestPhone === 'string' ? saved.guestPhone : '',
      guestEmail: typeof saved.guestEmail === 'string' ? saved.guestEmail : '',
    };
  } catch {
    return null;
  }
}

function freshDetails(saved: SavedGuest | null): GuestDetails {
  return { ...EMPTY_DETAILS, ...saved };
}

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
  readonly savedGuest = signal<SavedGuest | null>(readSavedGuest());
  readonly details = signal<GuestDetails>(freshDetails(this.savedGuest()));
  readonly original = signal<BookingResponse | null>(null);
  readonly basePath = computed(() => {
    const original = this.original();
    return original ? `/book/change/${original.code}` : '/book';
  });
  readonly exceptBookingId = computed(() => this.original()?.id);
  readonly changed = computed(() => {
    const original = this.original();
    const startsAt = this.startsAt();
    if (!original || !startsAt) return true;
    return (
      toUtcIso(startsAt) !== toUtcIso(original.startsAt) ||
      this.guests() !== original.guests ||
      this.table()?.tableId !== original.tableId
    );
  });

  readonly endsAt = computed(() => {
    const startsAt = this.startsAt();
    const minutes = this.restaurant.settings.value()?.bookingDurationMinutes;
    if (!startsAt || !minutes) return null;
    return new Date(new Date(startsAt).getTime() + minutes * 60_000).toISOString();
  });

  startChange(booking: BookingResponse, table: TableAvailability | null): void {
    this.original.set(booking);
    this.guests.set(booking.guests);
    this.date.set(utcDate(new Date(booking.startsAt)));
    this.startsAt.set(toUtcIso(booking.startsAt));
    this.table.set(table);
    this.details.set(freshDetails(this.savedGuest()));
  }

  reset(): void {
    this.original.set(null);
    this.guests.set(2);
    this.date.set(utcDate(new Date()));
    this.startsAt.set(null);
    this.details.set(freshDetails(this.savedGuest()));
  }

  rememberGuest(details: GuestDetails): void {
    const saved: SavedGuest = {
      guestName: details.guestName.trim(),
      guestPhone: details.guestPhone.trim(),
      guestEmail: details.guestEmail.trim(),
    };
    localStorage.setItem(SAVED_GUEST_KEY, JSON.stringify(saved));
    this.savedGuest.set(saved);
  }

  forgetGuest(): void {
    localStorage.removeItem(SAVED_GUEST_KEY);
    this.savedGuest.set(null);
    this.details.update((details) => ({
      ...details,
      guestName: '',
      guestPhone: '',
      guestEmail: '',
    }));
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
