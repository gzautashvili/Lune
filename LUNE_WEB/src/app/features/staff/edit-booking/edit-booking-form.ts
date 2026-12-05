import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideCircleAlert, lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { firstValueFrom } from 'rxjs';
import type {
  AvailabilitySlot,
  BookingResponse,
  TableAvailability,
  UpdateBookingRequest,
} from '@core/api/api.types';
import { firstProblemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { addDays, addMinutes, dayStart, hhmm, toUtcIso, utcDate } from '@core/time/utc';
import { canPickTable } from '@shared/floor-plan/floor-plan';
import { PluralPipe } from '@shared/plural';

@Component({
  selector: 'app-edit-booking-form',
  imports: [
    DatePipe,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmDialogImports,
    HlmLabel,
    HlmSelectImports,
    PluralPipe,
  ],
  providers: [provideIcons({ lucideCalendar, lucideCircleAlert, lucideX })],
  templateUrl: './edit-booking-form.html',
})
export class EditBookingForm {
  private readonly http = inject(HttpClient);
  private readonly restaurant = inject(RestaurantService);

  readonly booking = input.required<BookingResponse>();
  readonly done = output();

  protected readonly today = utcDate(new Date());
  protected readonly bookedToday = computed(
    () => this.booking().startsAt.slice(0, 10) === this.today,
  );
  protected readonly lastDate = computed(() => {
    const maxDays = this.restaurant.settings.value()?.maxDaysAhead;
    return maxDays === undefined ? null : addDays(this.today, maxDays);
  });
  protected readonly partySizes = computed(() => {
    const max = this.restaurant.settings.value()?.maxGuests ?? this.booking().guests;
    return Array.from({ length: Math.max(max, this.booking().guests) }, (_, i) => i + 1);
  });

  protected readonly date = linkedSignal(() => this.booking().startsAt.slice(0, 10));
  protected readonly dateStart = computed(() => dayStart(this.date()));
  protected readonly guests = linkedSignal(() => this.booking().guests);

  private readonly slots = httpResource<AvailabilitySlot[]>(() => ({
    url: '/api/bookings/availability',
    params: { date: this.date(), guests: this.guests(), exceptBookingId: this.booking().id },
  }));
  protected readonly times = computed(() =>
    (this.slots.hasValue() ? this.slots.value() : [])
      .filter((slot) => slot.freeTables > 0)
      .map((slot) => slot.startsAt),
  );
  protected readonly startsAt = linkedSignal<string[] | undefined, string | null>({
    source: () => (this.slots.hasValue() ? this.times() : undefined),
    computation: (times, previous) => {
      const current = previous ? previous.value : this.booking().startsAt;
      if (!times || !current) return current;
      return times.find((time) => sameMoment(time, current)) ?? null;
    },
  });
  protected readonly endsAt = computed(() => {
    const startsAt = this.startsAt();
    const minutes = this.restaurant.settings.value()?.bookingDurationMinutes;
    return startsAt && minutes ? addMinutes(startsAt, minutes) : null;
  });

  private readonly tables = httpResource<TableAvailability[]>(() => {
    const startsAt = this.startsAt();
    return startsAt
      ? {
          url: '/api/bookings/tables',
          params: { startsAt, guests: this.guests(), exceptBookingId: this.booking().id },
        }
      : undefined;
  });
  protected readonly freeTables = computed(() =>
    (this.tables.hasValue() ? this.tables.value() : []).filter(canPickTable),
  );
  protected readonly tableId = linkedSignal<TableAvailability[] | undefined, string | null>({
    source: () => (this.tables.hasValue() ? this.freeTables() : undefined),
    computation: (tables, previous) => {
      const current = previous ? previous.value : this.booking().tableId;
      if (!tables || !current) return current;
      return tables.some((t) => t.tableId === current) ? current : null;
    },
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly changed = computed(() => {
    const b = this.booking();
    const startsAt = this.startsAt();
    return (
      !!startsAt &&
      (!sameMoment(startsAt, b.startsAt) ||
        this.guests() !== b.guests ||
        this.tableId() !== b.tableId)
    );
  });
  protected readonly canSave = computed(
    () => this.changed() && !!this.tableId() && !this.tables.isLoading() && !this.saving(),
  );

  protected readonly timeHint = computed(() => {
    if (this.slots.isLoading()) return 'Loading times…';
    if (this.slots.error()) return 'The times couldn’t be loaded.';
    if (!this.times().length) return 'No free times for this day and party size.';
    return null;
  });
  protected readonly tableHint = computed(() => {
    if (!this.startsAt()) return 'Choose a time first.';
    if (this.tables.isLoading()) return 'Loading tables…';
    if (this.tables.error()) return 'The tables couldn’t be loaded.';
    if (!this.freeTables().length) return 'No free tables at this time.';
    return null;
  });

  protected readonly tableLabel = (tableId: string | null): string => {
    const table = this.freeTables().find((t) => t.tableId === tableId);
    return table ? `Table ${table.number} · ${table.seats} seats` : '';
  };
  protected readonly timeLabel = (time: string | null): string => (time ? hhmm(time) : '');

  protected pickDate(value: string): void {
    if (value) this.date.set(value);
  }

  protected openPicker(event: Event): void {
    (event.target as HTMLInputElement).showPicker?.();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const startsAt = this.startsAt();
    const tableId = this.tableId();
    if (!this.canSave() || !startsAt || !tableId) return;

    this.saving.set(true);
    this.error.set(null);
    const body: UpdateBookingRequest = {
      startsAt: toUtcIso(startsAt),
      guests: this.guests(),
      tableId,
    };
    try {
      await firstValueFrom(this.http.put(`/api/bookings/${this.booking().id}`, body));
      toast.success(`${this.booking().guestName}’s booking is changed.`);
      this.done.emit();
    } catch (e) {
      this.error.set(firstProblemMessage(toProblemDetails(e)));
      this.slots.reload();
      this.tables.reload();
    } finally {
      this.saving.set(false);
    }
  }
}

function sameMoment(a: string, b: string): boolean {
  return Date.parse(a) === Date.parse(b);
}
