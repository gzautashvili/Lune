import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-room-legend',
  host: { class: 'block' },
  template: `
    <ul class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs leading-4 text-muted-foreground">
      @for (item of items(); track item.label) {
        <li class="flex items-center gap-1.5">
          <span class="size-3 rounded-[3px] border" [class]="item.swatch" aria-hidden="true"></span>
          {{ item.label }}
        </li>
      }
    </ul>
  `,
})
export class RoomLegend {
  readonly duration = input<string | null>(null);
  readonly showSelected = input(false);
  readonly unavailableLabel = input('Closed');

  protected readonly items = computed(() => [
    { label: 'Free', swatch: 'border-table-free-border bg-table-free' },
    ...(this.showSelected() ? [{ label: 'Selected', swatch: 'border-primary bg-primary' }] : []),
    { label: 'Seated now', swatch: 'border-status-seated bg-status-seated/14' },
    {
      label: `Booked within ${this.duration() ?? '…'}`,
      swatch: 'border-status-confirmed bg-status-confirmed/14',
    },
    {
      label: this.unavailableLabel(),
      swatch: 'border-dashed border-muted-foreground bg-card',
    },
  ]);
}
