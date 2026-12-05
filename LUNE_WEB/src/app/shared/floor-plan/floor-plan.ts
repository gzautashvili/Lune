import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { TableAvailability, TableAvailabilityStatus } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideArrowUp } from '@ng-icons/lucide';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { FloorPlanTable, type FloorPlanTableLook, tableSize } from './floor-plan-table';

export interface FloorPlanSpot {
  tableId: string;
  number: number;
  seats: number;
  positionX: number;
  positionY: number;
  look: Exclude<FloorPlanTableLook, 'selected'>;
  state: string;
  pickable: boolean;
  tag?: { text: string; tone: TagTone } | null;
}

export interface FloorPlanMove {
  tableId: string;
  positionX: number;
  positionY: number;
}

type TagTone = 'seated' | 'upcoming' | 'muted' | 'dark';

export function canPickTable(table: TableAvailability): boolean {
  return table.status === 'Free' || table.status === 'Yours';
}

export function guestSpot(table: TableAvailability): FloorPlanSpot {
  const pickable = canPickTable(table);
  return {
    ...table,
    look: pickable ? 'free' : table.status === 'Booked' ? 'booked' : 'unavailable',
    state: STATUS_LABELS[table.status],
    pickable,
  };
}

const ROOM_WIDTH = 756;
export const CELL = 36;
const FLOOR_TOP = 36;
const MIN_SCALE = 0.6;

const MAX_CELL = 20;
const DRAG_THRESHOLD = 4;

const TAG_TONES: Record<TagTone, string> = {
  seated:
    'border-status-seated/50 bg-card text-[color-mix(in_oklab,var(--status-seated),black_30%)]',
  upcoming: 'border-status-confirmed/50 bg-card text-status-confirmed',
  muted: 'border-muted-foreground/50 bg-card text-muted-foreground',
  dark: 'border-foreground bg-foreground px-2 text-background',
};

const STATUS_LABELS: Record<TableAvailabilityStatus, string> = {
  Free: 'free · click to choose',
  Yours: 'your current table · click to keep it',
  Booked: 'booked at this time',
  TooSmall: 'too small for your party',
  TooBig: 'for bigger groups',
  Closed: 'closed',
};

const BOTTLES = ['wine', 'green', 'brass', 'wine', 'green', 'brass', 'wine', 'green', 'brass'];
const STOOLS = [0, 1, 2, 3, 4, 5];
const WINDOWS = [24, 168, 312, 456];
const PLANTS = [344, 496, 706];

@Component({
  selector: 'app-floor-plan',
  imports: [NgOptimizedImage, NgIcon, HlmTooltip, FloorPlanTable],
  providers: [provideIcons({ lucideArrowRight, lucideArrowUp })],
  host: { class: 'flex flex-col gap-3' },
  template: `
    <div class="relative">
      <div #viewport class="overflow-x-auto overflow-y-hidden" (scroll)="onScroll()">
        <div
          class="relative h-170 w-189 font-sans"
          [style.zoom]="scale()"
          role="group"
          [attr.aria-label]="ariaLabel()"
        >
          <div aria-hidden="true">
            <div class="absolute inset-x-0 top-0 h-7 rounded-md bg-muted"></div>
            <p
              class="absolute inset-x-0 top-1.75 text-center text-xs leading-4 font-semibold tracking-[0.1em] text-muted-foreground uppercase"
            >
              {{ street() }}
            </p>

            <svg class="absolute top-9 left-0 rounded" width="756" height="612">
              <defs>
                <pattern id="lune-planks" width="180" height="48" patternUnits="userSpaceOnUse">
                  <rect y="23.5" width="180" height="1" class="fill-border" />
                  <rect y="47.5" width="180" height="1" class="fill-border" />
                  <rect x="60" width="1" height="24" class="fill-border" />
                  <rect x="150" y="24" width="1" height="24" class="fill-border" />
                </pattern>
              </defs>
              <rect width="756" height="612" class="fill-background" />
              <rect width="756" height="612" fill="url(#lune-planks)" />
              @if (grid()) {
                <defs>
                  <pattern id="lune-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                    <rect x="35.5" width="1" height="36" class="fill-foreground/7" />
                    <rect y="35.5" width="36" height="1" class="fill-foreground/7" />
                  </pattern>
                </defs>
                <rect width="756" height="612" fill="url(#lune-grid)" />
              }
            </svg>
            <div class="absolute top-9 left-0 h-153 w-189 rounded border-6 border-foreground"></div>

            @for (left of windows; track left) {
              <div
                class="absolute top-9 h-1.5 w-30 border-[1.5px] border-brass bg-card"
                [style.left.px]="left"
              ></div>
              <div class="absolute top-9 h-1.5 w-0.5 bg-brass" [style.left.px]="left + 59"></div>
            }

            <div class="absolute top-15 left-180.5 h-78 w-7 rounded border bg-muted"></div>
            @for (bottle of bottles; track $index) {
              <span class="absolute left-183 block" [style.top.px]="72 + $index * 32">
                <img
                  [ngSrc]="'/floor-plan/bottle-' + bottle + '.svg'"
                  width="8"
                  height="8"
                  alt=""
                />
              </span>
            }
            <div
              class="absolute top-18 left-156 flex h-72 w-11 items-center justify-center rounded-lg border-[1.5px] border-brass bg-brass"
            >
              <span
                class="rotate-90 text-xs leading-4 font-semibold tracking-[0.1em] text-foreground uppercase"
              >
                Bar
              </span>
            </div>
            @for (stool of stools; track stool) {
              <span class="absolute left-148.5 block" [style.top.px]="84 + stool * 46">
                <img ngSrc="/floor-plan/bar-stool.svg" width="22" height="22" alt="" />
              </span>
            }

            <div class="absolute top-126 left-187.5 h-16 w-1.5 bg-background"></div>
            <img
              class="absolute top-126 left-171.5"
              ngSrc="/floor-plan/kitchen-door-swing.svg"
              width="64"
              height="64"
              alt=""
            />
            <p class="absolute top-132 left-144.25 text-xs leading-4 text-muted-foreground">
              Kitchen · staff only
            </p>

            <div class="absolute top-160.5 left-99 h-1.5 w-21 bg-background"></div>
            <img
              class="absolute top-139.5 left-99"
              ngSrc="/floor-plan/entrance-door-swing.svg"
              width="84"
              height="84"
              alt=""
            />
            <p
              class="absolute top-164 left-98 flex items-center gap-1.5 text-xs leading-4 font-semibold tracking-[0.1em] text-foreground uppercase"
            >
              <ng-icon name="lucideArrowUp" size="12" />
              Entrance
            </p>

            @for (left of plants; track left) {
              <span class="absolute top-150 block" [style.left.px]="left">
                <img ngSrc="/floor-plan/plant.svg" width="32" height="32" alt="" />
              </span>
              <span class="absolute top-152.5 block" [style.left.px]="left + 10">
                <img ngSrc="/floor-plan/plant-core.svg" width="12" height="12" alt="" />
              </span>
            }
          </div>

          @for (table of tables(); track table.tableId) {
            @let selected = table.tableId === selectedId();
            @let label = tableLabel(table, selected);
            <button
              type="button"
              class="absolute rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-not-allowed"
              [class.cursor-grab]="draggable()"
              [class.touch-none]="draggable()"
              [hlmTooltip]="label"
              [style.left.px]="table.positionX * cell"
              [style.top.px]="tableTop(table)"
              [attr.aria-disabled]="table.pickable ? null : true"
              [attr.aria-pressed]="selected"
              [attr.aria-label]="label"
              (click)="choose(table)"
              (pointerdown)="startDrag($event, table)"
              (pointermove)="moveDrag($event)"
              (pointerup)="endDrag()"
              (pointercancel)="endDrag()"
            >
              @if (selected && selection() === 'ring') {
                <span
                  class="pointer-events-none absolute -inset-1.5 rounded-xl border-2 border-primary"
                  aria-hidden="true"
                ></span>
              }
              <app-floor-plan-table
                [number]="table.number"
                [seats]="table.seats"
                [look]="selected && selection() === 'fill' ? 'selected' : table.look"
              />
            </button>
            @if (table.tag; as tag) {
              @let size = tableSize(table.seats);
              <div
                class="pointer-events-none absolute"
                aria-hidden="true"
                [style.left.px]="table.positionX * cell + size.width / 2"
                [style.top.px]="tableTop(table) + size.height + 2"
              >
                <p
                  class="-translate-x-1/2 rounded-full border px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap"
                  [class]="tagTones[tag.tone]"
                  [style.zoom]="1 / scale()"
                >
                  {{ tag.text }}
                </p>
              </div>
            }
          }
        </div>
      </div>
      @if (overflowing() && !scrolledToEnd()) {
        <div
          class="pointer-events-none absolute inset-y-0 -right-0.5 w-10 bg-linear-to-r from-card/0 to-card"
          aria-hidden="true"
        ></div>
      }
    </div>

    @if (overflowing()) {
      <p class="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
        Swipe to see the bar and the rest of the room
        <ng-icon name="lucideArrowRight" size="14" aria-hidden="true" />
      </p>
    }
  `,
})
export class FloorPlan {
  readonly tables = input.required<FloorPlanSpot[]>();
  readonly selectedId = model<string | null>(null);
  readonly street = input<string | null>(null);
  readonly ariaLabel = input('Tables');
  readonly selectedState = input('your table');
  readonly selection = input<'fill' | 'ring'>('fill');
  readonly grid = input(false, { transform: booleanAttribute });
  readonly draggable = input(false, { transform: booleanAttribute });
  readonly tableMove = output<FloorPlanMove>();

  private drag: {
    table: FloorPlanSpot;
    pointerX: number;
    pointerY: number;
    moved: boolean;
  } | null = null;
  private skipClick = false;

  protected readonly cell = CELL;
  protected readonly bottles = BOTTLES;
  protected readonly stools = STOOLS;
  protected readonly windows = WINDOWS;
  protected readonly plants = PLANTS;
  protected readonly tagTones = TAG_TONES;
  protected readonly tableSize = tableSize;

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly viewportWidth = signal(ROOM_WIDTH);
  protected readonly scrolledToEnd = signal(false);

  protected readonly scale = computed(() =>
    Math.min(1, Math.max(MIN_SCALE, this.viewportWidth() / ROOM_WIDTH)),
  );
  protected readonly overflowing = computed(
    () => this.viewportWidth() < ROOM_WIDTH * this.scale() - 1,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.viewport().nativeElement;
      const observer = new ResizeObserver(() => {
        this.viewportWidth.set(element.clientWidth);
        this.onScroll();
      });
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected onScroll(): void {
    const element = this.viewport().nativeElement;
    this.scrolledToEnd.set(element.scrollLeft + element.clientWidth >= element.scrollWidth - 1);
  }

  protected tableTop(table: FloorPlanSpot): number {
    const roundOffset = table.seats <= 2 ? 8 : 0;
    return FLOOR_TOP + table.positionY * CELL + roundOffset;
  }

  protected tableLabel(table: FloorPlanSpot, selected: boolean): string {
    const state = selected && this.selection() === 'fill' ? this.selectedState() : table.state;
    const tag = table.tag ? ` · ${table.tag.text}` : '';
    return `Table ${table.number} · ${table.seats} seats · ${state}${tag}`;
  }

  protected choose(table: FloorPlanSpot): void {
    if (this.skipClick) {
      this.skipClick = false;
      return;
    }
    if (table.pickable) this.selectedId.set(table.tableId);
  }

  protected startDrag(event: PointerEvent, table: FloorPlanSpot): void {
    this.skipClick = false;
    if (!this.draggable() || !table.pickable || event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.drag = { table, pointerX: event.clientX, pointerY: event.clientY, moved: false };
    this.selectedId.set(table.tableId);
  }

  protected moveDrag(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const dx = event.clientX - drag.pointerX;
    const dy = event.clientY - drag.pointerY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const step = CELL * this.scale();
    const positionX = clamp(drag.table.positionX + Math.round(dx / step));
    const positionY = clamp(drag.table.positionY + Math.round(dy / step));
    this.tableMove.emit({ tableId: drag.table.tableId, positionX, positionY });
  }

  protected endDrag(): void {
    if (this.drag?.moved) this.skipClick = true;
    this.drag = null;
  }
}

function clamp(cell: number): number {
  return Math.min(MAX_CELL, Math.max(0, cell));
}
