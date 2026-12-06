import { NgTemplateOutlet, formatDate } from '@angular/common';
import {
  Component,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideChevronDown, lucideChevronUp } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCalendar } from '@spartan-ng/helm/calendar';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { injectMediaQuery } from '@core/layout/media-query';
import { dayStart, localDate } from '@core/time/local-time';

@Component({
  selector: 'app-date-picker',
  imports: [NgTemplateOutlet, NgIcon, HlmButton, HlmCalendar, HlmPopoverImports, HlmSheetImports],
  providers: [provideIcons({ lucideCalendar, lucideChevronDown, lucideChevronUp })],
  host: { class: 'inline-flex' },
  template: `
    <ng-template #trigger>
      <ng-icon name="lucideCalendar" aria-hidden="true" />
      <span class="flex-1 text-center">{{ label() ?? formatDay(value()) }}</span>
      <ng-icon [name]="open() ? 'lucideChevronUp' : 'lucideChevronDown'" aria-hidden="true" />
    </ng-template>

    @if (sheet() && isPhone()) {
      <hlm-sheet side="bottom" (stateChanged)="open.set($event === 'open')">
        <button
          hlmSheetTrigger
          hlmBtn
          type="button"
          [variant]="active() ? 'default' : 'outline'"
          [class]="triggerClass()"
          [attr.aria-label]="ariaLabel()"
          aria-haspopup="dialog"
        >
          <ng-container *ngTemplateOutlet="trigger" />
        </button>

        <hlm-sheet-content
          *hlmSheetPortal="let ctx"
          class="max-h-[90dvh] gap-5 overflow-y-auto rounded-t-xl bg-card px-4 pt-6 pb-4"
        >
          <span class="mx-auto -mt-3 h-1 w-10 rounded-full bg-border" aria-hidden="true"></span>
          <hlm-sheet-header class="gap-1 p-0 pr-10">
            <h2 hlmSheetTitle class="font-serif text-xl leading-7 font-medium">Pick a date</h2>
            @if (hint()) {
              <p hlmSheetDescription class="text-sm leading-5">{{ hint() }}</p>
            }
          </hlm-sheet-header>
          <hlm-calendar
            class="self-center"
            [date]="pendingDate()"
            [min]="minDate()"
            [max]="maxDate()"
            [defaultFocusedDate]="pendingDate()"
            (dateChange)="pending.set(fromDate($event))"
          />
          <button
            hlmBtn
            size="lg"
            type="button"
            class="w-full"
            [disabled]="!pending()"
            (click)="choose(pending()); ctx.close()"
          >
            Choose {{ formatDay(pending()) }}
          </button>
        </hlm-sheet-content>
      </hlm-sheet>
    } @else {
      <hlm-popover [align]="align()" sideOffset="4" (stateChanged)="open.set($event === 'open')">
        <button
          hlmPopoverTrigger
          hlmBtn
          type="button"
          [variant]="active() ? 'default' : 'outline'"
          [class]="triggerClass()"
          [attr.aria-label]="ariaLabel()"
        >
          <ng-container *ngTemplateOutlet="trigger" />
        </button>

        <hlm-popover-content
          *hlmPopoverPortal="let ctx"
          class="w-auto gap-2 rounded-lg border bg-card p-3 shadow-md ring-0"
        >
          <hlm-calendar
            [date]="valueDate()"
            [min]="minDate()"
            [max]="maxDate()"
            [defaultFocusedDate]="valueDate()"
            (dateChange)="choose(fromDate($event)); ctx.close()"
          />
          @if (hint() || today()) {
            <div class="flex min-h-9 items-center justify-between gap-4 border-t pt-2">
              <p class="text-xs leading-4 text-muted-foreground">{{ hint() }}</p>
              @if (today(); as today) {
                <button
                  hlmBtn
                  variant="ghost"
                  size="sm"
                  type="button"
                  (click)="choose(today); ctx.close()"
                >
                  Today
                </button>
              }
            </div>
          }
        </hlm-popover-content>
      </hlm-popover>
    }
  `,
})
export class DatePicker {
  readonly value = model<string | null>(null);
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly hint = input('');
  readonly today = input<string | null>(null);
  readonly label = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly active = input(false, { transform: booleanAttribute });
  readonly sheet = input(false, { transform: booleanAttribute });
  readonly align = input<'start' | 'center' | 'end'>('start');
  readonly triggerClass = input('');

  protected readonly formatDay = formatDay;
  protected readonly isPhone = injectMediaQuery('(max-width: 767px)');
  protected readonly open = signal(false);
  protected readonly pending = linkedSignal(() => this.value());

  protected readonly valueDate = computed(() => toDate(this.value()));
  protected readonly pendingDate = computed(() => toDate(this.pending()));
  protected readonly minDate = computed(() => toDate(this.min()));
  protected readonly maxDate = computed(() => toDate(this.max()));

  protected choose(day: string | null): void {
    if (day) this.value.set(day);
  }

  protected fromDate(date: Date | undefined): string | null {
    return date ? localDate(date) : null;
  }
}

function toDate(day: string | null): Date | undefined {
  return day ? new Date(dayStart(day)) : undefined;
}

function formatDay(day: string | null): string {
  return day ? formatDate(dayStart(day), 'EEE, d MMM', 'en-US') : '';
}
