import { Component, input } from '@angular/core';

@Component({
  selector: 'app-room-legend',
  host: { class: 'block' },
  template: `
    <ul class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs leading-4 text-muted-foreground">
      <li class="flex items-center gap-1.5">
        <span
          class="size-3 rounded-[3px] border border-table-free-border bg-table-free"
          aria-hidden="true"
        ></span>
        Free
      </li>
      @if (showSelected()) {
        <li class="flex items-center gap-1.5">
          <span
            class="size-3 rounded-[3px] border border-primary bg-primary"
            aria-hidden="true"
          ></span>
          Selected
        </li>
      }
      <li class="flex items-center gap-1.5">
        <span
          class="size-3 rounded-[3px] border border-status-seated bg-status-seated/14"
          aria-hidden="true"
        ></span>
        Seated now
      </li>
      <li class="flex items-center gap-1.5">
        <span
          class="size-3 rounded-[3px] border border-status-confirmed bg-status-confirmed/14"
          aria-hidden="true"
        ></span>
        Booked within {{ duration() ?? '…' }}
      </li>
      <li class="flex items-center gap-1.5">
        <span
          class="size-3 rounded-[3px] border border-dashed border-muted-foreground bg-card"
          aria-hidden="true"
        ></span>
        {{ unavailableLabel() }}
      </li>
    </ul>
  `,
})
export class RoomLegend {
  readonly duration = input<string | null>(null);
  readonly showSelected = input(false);
  readonly unavailableLabel = input('Closed');
}
