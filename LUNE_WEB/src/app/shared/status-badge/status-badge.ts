import { Component, computed, input } from '@angular/core';
import type { BookingStatus } from '@core/api/api.types';

const STYLES: Record<BookingStatus, { label: string; badge: string; dot: string }> = {
  Confirmed: { label: 'Confirmed', badge: 'bg-status-confirmed/12', dot: 'bg-status-confirmed' },
  Seated: { label: 'Seated', badge: 'bg-status-seated/12', dot: 'bg-status-seated' },
  Completed: { label: 'Completed', badge: 'bg-status-completed/12', dot: 'bg-status-completed' },
  NoShow: { label: 'No-show', badge: 'bg-status-no-show/12', dot: 'bg-status-no-show' },
  Cancelled: { label: 'Cancelled', badge: 'bg-status-cancelled/12', dot: 'bg-status-cancelled' },
};

@Component({
  selector: 'app-status-badge',
  host: { class: 'inline-flex' },
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs leading-4 font-medium text-foreground"
      [class]="style().badge"
    >
      <span class="size-1.5 rounded-full" [class]="style().dot" aria-hidden="true"></span>
      {{ style().label }}
    </span>
  `,
})
export class StatusBadge {
  readonly status = input.required<BookingStatus>();
  protected readonly style = computed(() => STYLES[this.status()]);
}
