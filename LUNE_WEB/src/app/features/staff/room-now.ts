import { httpResource } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { BookingResponse, TableResponse } from '@core/api/api.types';
import { RestaurantService, formatDuration } from '@core/restaurant/restaurant.service';
import { localDate } from '@core/time/local-time';
import type { FloorPlanSpot } from '@shared/floor-plan/floor-plan';

const MINUTE = 60_000;

export interface TableNow {
  table: TableResponse;
  seated: BookingResponse | null;
  upcoming: BookingResponse | null;
  next: BookingResponse | null;
}

@Injectable()
export class RoomNow {
  private readonly restaurant = inject(RestaurantService);

  readonly now = signal(Date.now());
  readonly minute = computed(() => this.now() - (this.now() % MINUTE));
  private readonly today = computed(() => localDate(this.now()));

  private readonly duration = computed(
    () => this.restaurant.settings.value()?.bookingDurationMinutes ?? null,
  );
  readonly heldUntil = computed(() => holdEnd(this.now(), this.duration()));
  readonly durationLong = computed(() => {
    const minutes = this.duration();
    return minutes === null ? null : formatDuration(minutes);
  });
  readonly durationShort = computed(() => {
    const minutes = this.duration();
    if (minutes === null) return null;
    return minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`;
  });

  private readonly bookings = httpResource<BookingResponse[]>(() => ({
    url: '/api/bookings',
    params: { date: this.today() },
  }));
  private readonly tables = httpResource<TableResponse[]>(() => '/api/tables');

  readonly loaded = computed(() => this.tables.hasValue() && this.bookings.hasValue());
  readonly failed = computed(() => !!(this.tables.error() || this.bookings.error()));

  readonly street = this.restaurant.street;

  readonly rows = computed<TableNow[]>(() => {
    const now = this.now();
    const heldUntil = this.heldUntil();
    if (!this.tables.hasValue() || !this.bookings.hasValue()) return [];
    const bookings = this.bookings.value();
    return this.tables.value().map((table) => tableNow(table, bookings, now, heldUntil));
  });

  constructor() {
    const tick = setInterval(() => this.now.set(Date.now()), 15_000);
    const reload = setInterval(() => this.bookings.reload(), 60_000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(tick);
      clearInterval(reload);
    });
  }

  refresh(): void {
    this.now.set(Date.now());
    this.bookings.reload();
    this.tables.reload();
  }
}

export function holdEnd(now: number, durationMinutes: number | null): number | null {
  return durationMinutes === null ? null : now - (now % MINUTE) + durationMinutes * MINUTE;
}

export function tableNow(
  table: TableResponse,
  bookings: BookingResponse[],
  now: number,
  heldUntil: number | null,
): TableNow {
  const own = bookings.filter((b) => b.tableId === table.id);
  const seated = own.find((b) => b.status === 'Seated') ?? null;
  const ahead = own
    .filter((b) => b.status === 'Confirmed' && Date.parse(b.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const first = ahead[0] ?? null;
  const upcoming =
    first && (heldUntil === null || Date.parse(first.startsAt) < heldUntil) ? first : null;
  const next = (seated ? first : ahead.find((b) => b !== upcoming)) ?? null;
  return { table, seated, upcoming, next };
}

export function spotBase(
  table: TableResponse,
): Pick<FloorPlanSpot, 'tableId' | 'number' | 'seats' | 'positionX' | 'positionY'> {
  return {
    tableId: table.id,
    number: table.number,
    seats: table.seats,
    positionX: table.positionX,
    positionY: table.positionY,
  };
}

export function minutesLabel(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / MINUTE));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}
