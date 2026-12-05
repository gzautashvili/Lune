import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type {
  TableAvailability,
  TableAvailabilityStatus,
  UpdateBookingRequest,
} from '@core/api/api.types';
import { type ProblemDetails, problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideArrowRight,
  lucideCircleAlert,
  lucideCircleCheck,
  lucideInfo,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { FloorPlan, canPickTable, guestSpot } from '@shared/floor-plan/floor-plan';
import { firstValueFrom } from 'rxjs';
import { BookingDraft } from '../booking-draft';
import { BookingStepper, ChangeEyebrow } from '../booking-stepper';
import { BookingBar, BookingSummary } from '../booking-summary';

@Component({
  selector: 'app-table',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmCard,
    FloorPlan,
    BookingStepper,
    ChangeEyebrow,
    BookingSummary,
    BookingBar,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideArrowRight,
      lucideCircleAlert,
      lucideCircleCheck,
      lucideInfo,
    }),
  ],
  templateUrl: './table.html',
})
export default class Table {
  protected readonly draft = inject(BookingDraft);
  private readonly restaurant = inject(RestaurantService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  protected readonly tables = httpResource<TableAvailability[]>(() => {
    const startsAt = this.draft.startsAt();
    const exceptBookingId = this.draft.exceptBookingId();
    return startsAt
      ? {
          url: '/api/bookings/tables',
          params: {
            startsAt,
            guests: this.draft.guests(),
            ...(exceptBookingId && { exceptBookingId }),
          },
        }
      : undefined;
  });

  protected readonly saving = signal(false);
  protected readonly saveProblem = signal<ProblemDetails | null>(null);
  protected readonly problemMessage = problemMessage;

  protected readonly errorMessage = computed(() => {
    const error = this.tables.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly spots = computed(() => (this.tables.value() ?? []).map(guestSpot));

  protected readonly freeCount = computed(
    () => (this.tables.value() ?? []).filter((table) => canPickTable(table)).length,
  );

  protected readonly street = computed(
    () => this.restaurant.addressLines()?.street.replace(/^\d+\s+/, '') ?? null,
  );

  protected readonly notOffered = computed(() => {
    const tables = this.tables.value() ?? [];
    const numbersWith = (status: TableAvailabilityStatus) =>
      tables
        .filter((table) => table.status === status)
        .map((table) => table.number)
        .sort((a, b) => a - b);
    const guests = `${this.draft.guests()} ${this.draft.guests() === 1 ? 'guest' : 'guests'}`;
    const reasons = [
      describe(numbersWith('TooSmall'), `too small for ${guests}`),
      describe(numbersWith('TooBig'), 'for bigger groups'),
      describe(numbersWith('Closed'), 'closed'),
    ]
      .filter((reason) => reason !== null)
      .map((reason, i) => (i === 0 ? reason : reason.toLowerCase()));
    if (reasons.length === 0) return null;
    const last = reasons.pop();
    return reasons.length === 0 ? `${last}.` : `${reasons.join(', ')} and ${last}.`;
  });

  protected readonly barText = computed(() => {
    const table = this.draft.table();
    if (!table) return 'Pick a free table on the plan.';
    if (table.tableId === this.draft.original()?.tableId) {
      return `Table ${table.number} · same table as before`;
    }
    const window = table.positionY <= 1 ? ' · by the window' : '';
    return `Table ${table.number} · ${table.seats} seats${window}`;
  });

  constructor() {
    effect(() => {
      const tables = this.tables.value();
      if (!this.draft.original() || this.draft.table() || !tables) return;
      const yours = tables.find((table) => table.status === 'Yours');
      if (yours) this.draft.table.set(yours);
    });
    effect(() => {
      const chosen = this.draft.table();
      const tables = this.tables.value();
      if (!chosen || !tables) return;
      const current = tables.find((table) => table.tableId === chosen.tableId);
      if (!current || !canPickTable(current)) this.draft.table.set(null);
    });
  }

  protected selectTable(tableId: string | null): void {
    const table =
      this.tables.value()?.find((t) => t.tableId === tableId && canPickTable(t)) ?? null;
    this.draft.table.set(table);
  }

  protected continue(): void {
    if (this.draft.table()) void this.router.navigate(['/book/details']);
  }

  protected async save(): Promise<void> {
    const original = this.draft.original();
    const startsAt = this.draft.startsAt();
    const table = this.draft.table();
    if (!original || !startsAt || !table || this.saving()) return;
    this.saving.set(true);
    this.saveProblem.set(null);
    const request: UpdateBookingRequest = {
      startsAt,
      guests: this.draft.guests(),
      tableId: table.tableId,
    };
    try {
      await firstValueFrom(
        this.http.put(`/api/bookings/code/${encodeURIComponent(original.code)}`, request),
      );
      await this.router.navigate(['/my-booking'], {
        queryParams: { code: original.code },
        replaceUrl: true,
        state: { changed: true },
      });
      this.draft.reset();
    } catch (e) {
      this.saveProblem.set(toProblemDetails(e));
      this.tables.reload();
    } finally {
      this.saving.set(false);
    }
  }
}

function describe(numbers: number[], what: string): string | null {
  if (numbers.length === 0) return null;
  if (numbers.length === 1) return `Table ${numbers[0]} is ${what}`;
  const first = numbers[0];
  const last = numbers[numbers.length - 1];
  const list = last - first === numbers.length - 1 ? `${first}–${last}` : numbers.join(', ');
  return `Tables ${list} are ${what}`;
}
