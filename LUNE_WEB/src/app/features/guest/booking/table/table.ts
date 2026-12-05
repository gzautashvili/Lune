import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { TableAvailability } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideArrowRight, lucideInfo } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { FloorPlan, canPickTable } from '@shared/floor-plan/floor-plan';
import { BookingDraft } from '../booking-draft';
import { BookingStepper } from '../booking-stepper';
import { BookingBar, BookingSummary } from '../booking-summary';

@Component({
  selector: 'app-table',
  imports: [
    DatePipe,
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmCard,
    FloorPlan,
    BookingStepper,
    BookingSummary,
    BookingBar,
  ],
  providers: [provideIcons({ lucideArrowLeft, lucideArrowRight, lucideInfo })],
  templateUrl: './table.html',
})
export default class Table {
  protected readonly draft = inject(BookingDraft);
  private readonly restaurant = inject(RestaurantService);
  private readonly router = inject(Router);

  protected readonly tables = httpResource<TableAvailability[]>(() => {
    const startsAt = this.draft.startsAt();
    return startsAt
      ? {
          url: '/api/bookings/tables',
          params: { startsAt, guests: this.draft.guests() },
        }
      : undefined;
  });

  protected readonly errorMessage = computed(() => {
    const error = this.tables.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly freeCount = computed(
    () => (this.tables.value() ?? []).filter((table) => canPickTable(table)).length,
  );

  protected readonly street = computed(
    () => this.restaurant.addressLines()?.street.replace(/^\d+\s+/, '') ?? null,
  );

  protected readonly barText = computed(() => {
    const table = this.draft.table();
    if (!table) return 'Pick a free table on the plan.';
    const window = table.positionY === 0 ? ' · by the window' : '';
    return `Table ${table.number} · ${table.seats} seats${window}`;
  });

  constructor() {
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
}
