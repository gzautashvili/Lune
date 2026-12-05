import { Component, computed, input } from '@angular/core';

export type FloorPlanTableLook =
  'free' | 'selected' | 'booked' | 'unavailable' | 'seated' | 'upcoming';

type Shape = 'round' | 'square' | 'long';

const LOOKS: Record<FloorPlanTableLook, { piece: string; chair?: string; text: string }> = {
  free: { piece: 'border-table-free-border bg-table-free', text: 'text-primary' },
  selected: { piece: 'border-primary bg-primary', text: 'text-primary-foreground' },
  booked: { piece: 'border-muted-foreground bg-table-taken', text: 'text-muted-foreground' },
  unavailable: {
    piece: 'border-dashed border-muted-foreground bg-card',
    text: 'text-muted-foreground',
  },
  seated: {
    piece: 'border-status-seated bg-status-seated/14',
    chair: 'border-status-seated/70 bg-card',
    text: 'text-status-seated',
  },
  upcoming: {
    piece: 'border-status-confirmed bg-status-confirmed/14',
    chair: 'border-status-confirmed/70 bg-card',
    text: 'text-status-confirmed',
  },
};

@Component({
  selector: 'app-floor-plan-table',
  host: {
    class: 'relative block',
    'aria-hidden': 'true',
    '[style.filter]': "look() === 'selected' ? selectedShadow : null",
    '[style.width.px]': 'layout().width',
    '[style.height.px]': 'layout().height',
  },
  template: `
    @let l = layout();
    @if (l.sideChairs > 0) {
      <span
        class="absolute top-1/2 left-0 h-6 w-3.5 -translate-y-1/2 rounded border"
        [class]="chairClass()"
      ></span>
    }
    @if (l.sideChairs > 1) {
      <span
        class="absolute top-1/2 right-0 h-6 w-3.5 -translate-y-1/2 rounded border"
        [class]="chairClass()"
      ></span>
    }
    <span class="absolute inset-x-4.5 top-0 flex justify-around">
      @for (chair of l.top; track $index) {
        <span class="h-3.5 w-6 rounded border" [class]="chairClass()"></span>
      }
    </span>
    <span class="absolute inset-x-4.5 bottom-0 flex justify-around">
      @for (chair of l.bottom; track $index) {
        <span class="h-3.5 w-6 rounded border" [class]="chairClass()"></span>
      }
    </span>
    <span
      class="absolute flex items-center justify-center border-[1.5px] font-serif text-lg font-medium"
      [class]="tableClass()"
    >
      {{ number() }}
    </span>
  `,
})
export class FloorPlanTable {
  readonly number = input.required<number>();
  readonly seats = input.required<number>();
  readonly look = input.required<FloorPlanTableLook>();

  protected readonly selectedShadow =
    'drop-shadow(0 2px 2px rgb(31 38 33 / 0.06)) drop-shadow(0 4px 3px rgb(31 38 33 / 0.08))';

  protected readonly shape = computed<Shape>(() => {
    const seats = this.seats();
    if (seats <= 2) return 'round';
    if (seats <= 4) return 'square';
    return 'long';
  });

  protected readonly layout = computed(() => {
    const seats = this.seats();
    const size = tableSize(seats);
    switch (this.shape()) {
      case 'round':
        return { ...size, sideChairs: seats, top: [], bottom: [] };
      case 'square':
        return { ...size, sideChairs: 2, top: chairs(1), bottom: chairs(seats - 3) };
      case 'long': {
        const top = longTopChairs(seats);
        return { ...size, sideChairs: 2, top: chairs(top), bottom: chairs(seats - 2 - top) };
      }
    }
  });

  protected readonly chairClass = computed(() => {
    const look = LOOKS[this.look()];
    return look.chair ?? look.piece;
  });

  protected readonly tableClass = computed(() => {
    const look = LOOKS[this.look()];
    const shape =
      this.shape() === 'round' ? 'inset-x-4.5 inset-y-0 rounded-full' : 'inset-4.5 rounded-lg';
    return `${shape} ${look.piece} ${look.text}`;
  });
}

export function tableSize(seats: number): { width: number; height: number } {
  if (seats <= 2) return { width: 88, height: 52 };
  if (seats <= 4) return { width: 96, height: 96 };
  return { width: 48 * (longTopChairs(seats) + 1), height: 92 };
}

function longTopChairs(seats: number): number {
  return Math.ceil((seats - 2) / 2);
}

function chairs(count: number): number[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => i);
}
