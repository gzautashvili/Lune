import { Component, computed, input, model } from '@angular/core';
import type { TableAvailability, TableAvailabilityStatus } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight } from '@ng-icons/lucide';

export function canPickTable(table: TableAvailability): boolean {
  return table.status === 'Free' || table.status === 'Yours';
}

const STATUS_LABELS: Record<TableAvailabilityStatus, string> = {
  Free: 'free',
  Yours: 'your current table',
  Booked: 'booked at this time',
  TooSmall: 'too small for your party',
  TooBig: 'too big for your party',
  Closed: 'not in use',
};

@Component({
  selector: 'app-floor-plan',
  imports: [NgIcon],
  providers: [provideIcons({ lucideArrowRight })],
  host: { class: 'flex flex-col gap-3 lg:gap-4' },
  template: `
    <p
      class="rounded-md bg-accent py-1 text-center text-xs leading-4 text-muted-foreground lg:py-2"
    >
      Windows
      @if (street(); as street) {
        <span class="hidden lg:inline">· {{ street }}</span>
      }
    </p>

    <div
      role="group"
      [attr.aria-label]="ariaLabel()"
      class="grid grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-2 lg:grid-cols-[repeat(var(--columns),minmax(0,1fr))_3rem] lg:gap-4"
      [style.--columns]="grid().columns"
    >
      @for (table of tables(); track table.tableId) {
        @let selected = table.tableId === selectedId();
        <button
          type="button"
          class="flex h-18 flex-col items-center justify-center gap-0.5 rounded-xl border outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed lg:h-22"
          [class]="tileClass(table, selected)"
          [style.grid-column]="table.positionX + 1"
          [style.grid-row]="table.positionY + 1"
          [disabled]="!canPick(table)"
          [attr.aria-pressed]="selected"
          [attr.aria-label]="tableLabel(table, selected)"
          (click)="selectedId.set(table.tableId)"
        >
          <span class="font-serif text-2xl leading-8 font-medium" aria-hidden="true">
            {{ table.number }}
          </span>
          <span class="text-xs leading-4" aria-hidden="true">{{ table.seats }} seats</span>
        </button>
      }
      <div
        class="hidden items-center justify-center rounded-lg bg-muted lg:flex"
        [style.grid-column]="grid().columns + 1"
        [style.grid-row]="'1 / span ' + grid().rows"
      >
        <span class="text-xs leading-4 font-semibold tracking-[0.1em] text-muted-foreground">
          BAR
        </span>
      </div>
    </div>

    <p class="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
      <ng-icon name="lucideArrowRight" size="16" aria-hidden="true" />
      Entrance
    </p>
  `,
})
export class FloorPlan {
  readonly tables = input.required<TableAvailability[]>();
  readonly selectedId = model<string | null>(null);
  readonly street = input<string | null>(null);
  readonly ariaLabel = input('Tables');

  protected readonly grid = computed(() => {
    const tables = this.tables();
    return {
      columns: Math.max(1, ...tables.map((t) => t.positionX + 1)),
      rows: Math.max(1, ...tables.map((t) => t.positionY + 1)),
    };
  });

  protected tileClass(table: TableAvailability, selected: boolean): string {
    if (selected) return 'border-2 border-primary bg-primary text-primary-foreground shadow-md';
    if (canPickTable(table))
      return 'border-table-free-border bg-table-free text-primary hover:border-primary';
    if (table.status === 'Booked') return 'border-table-taken bg-table-taken text-muted-foreground';
    return 'border-dashed border-border bg-card text-muted-foreground';
  }

  protected tableLabel(table: TableAvailability, selected: boolean): string {
    const state = selected ? 'chosen' : STATUS_LABELS[table.status];
    return `Table ${table.number}, ${table.seats} seats, ${state}`;
  }

  protected canPick(table: TableAvailability): boolean {
    return canPickTable(table);
  }
}
