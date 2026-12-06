import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArmchair,
  lucideArrowLeft,
  lucideCalendarX,
  lucideChevronLeft,
  lucideChevronRight,
  lucideCircleAlert,
  lucideCircleCheck,
  lucideCopy,
  lucideEllipsis,
  lucidePencil,
  lucideSearch,
  lucideSearchX,
  lucideUser,
  lucideUserX,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { firstValueFrom } from 'rxjs';
import type { BookingResponse, BookingStatus, TableResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { addDays, dayStart, localDate } from '@core/time/local-time';
import { ERROR_TOAST } from '@core/toast/error-toast';
import { DatePicker } from '@shared/date-picker/date-picker';
import { EmptyState } from '@shared/empty-state/empty-state';
import { PluralPipe, plural } from '@shared/plural';
import { StatusBadge } from '@shared/status-badge/status-badge';
import { EditBookingForm } from '../edit-booking/edit-booking-form';
import { holdEnd, tableNow } from '../room-now';

type StatusFilter = 'All' | BookingStatus;
type BookingAction = 'seat' | 'complete' | 'no-show' | 'cancel';

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Seated', label: 'Seated' },
  { value: 'Completed', label: 'Completed' },
  { value: 'NoShow', label: 'No-show' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const ACTION_TITLE: Record<BookingAction, string> = {
  seat: 'Guests seated',
  complete: 'Visit completed',
  'no-show': 'Marked as no-show',
  cancel: 'Booking cancelled',
};

interface RowAction {
  action: BookingAction;
  icon: string;
  tooltip: string;
  variant: 'default' | 'outline';
  label: (guestName: string) => string;
}

const ROW_ACTIONS = {
  seat: {
    action: 'seat',
    icon: 'lucideArmchair',
    tooltip: 'Seat guests',
    variant: 'default',
    label: (name) => `Seat ${name}`,
  },
  noShow: {
    action: 'no-show',
    icon: 'lucideUserX',
    tooltip: 'Mark as no-show',
    variant: 'outline',
    label: (name) => `Mark ${name} as no-show`,
  },
  complete: {
    action: 'complete',
    icon: 'lucideCircleCheck',
    tooltip: 'Complete visit',
    variant: 'outline',
    label: (name) => `Complete ${name}’s visit`,
  },
} satisfies Record<string, RowAction>;

const DAY_MS = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-day-sheet',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    RouterLink,
    NgIcon,
    HlmBadge,
    HlmButton,
    HlmSkeleton,
    DatePicker,
    EmptyState,
    HlmInput,
    HlmTooltip,
    HlmAlertDialogImports,
    HlmDialogImports,
    EditBookingForm,
    HlmDropdownMenuImports,
    HlmToggleGroupImports,
    PluralPipe,
    StatusBadge,
  ],
  providers: [
    provideIcons({
      lucideArmchair,
      lucideArrowLeft,
      lucideCalendarX,
      lucideChevronLeft,
      lucideChevronRight,
      lucideCircleAlert,
      lucideCircleCheck,
      lucideCopy,
      lucideEllipsis,
      lucidePencil,
      lucideSearch,
      lucideSearchX,
      lucideUser,
      lucideUserX,
      lucideX,
    }),
  ],
  templateUrl: './day-sheet.html',
})
export default class DaySheet {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly restaurant = inject(RestaurantService);

  readonly date = input<string>();

  protected readonly filters = FILTERS;
  protected readonly now = signal(Date.now());
  protected readonly today = computed(() => localDate(this.now()));
  protected readonly day = computed(() => {
    const date = this.date();
    return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : this.today();
  });
  protected readonly isToday = computed(() => this.day() === this.today());
  protected readonly dayStart = computed(() => dayStart(this.day()));
  protected readonly dayBadge = computed(() => {
    const days = Math.round(
      (Date.parse(this.dayStart()) - Date.parse(dayStart(this.today()))) / DAY_MS,
    );
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days === -1) return 'Yesterday';
    return days > 1 ? `In ${days} days` : `${-days} days ago`;
  });

  protected readonly bookings = httpResource<BookingResponse[]>(() => ({
    url: '/api/bookings',
    params: { date: this.day() },
  }));
  protected readonly tables = httpResource<TableResponse[]>(() => '/api/tables');
  protected readonly loading = computed(
    () => this.bookings.isLoading() && !this.bookings.hasValue(),
  );
  protected readonly tablesLoading = computed(
    () => this.tables.isLoading() && !this.tables.hasValue(),
  );

  protected readonly status = signal<StatusFilter>('All');
  protected readonly search = signal('');
  protected readonly pending = signal<string | null>(null);
  protected readonly menuFor = signal<string | null>(null);
  protected readonly cancelTarget = signal<BookingResponse | null>(null);
  protected readonly editTarget = signal<BookingResponse | null>(null);

  private readonly all = computed(() => this.bookings.value() ?? []);
  private readonly active = computed(() => this.all().filter((b) => b.status !== 'Cancelled'));

  protected readonly counts = computed(() => {
    const counts: Record<StatusFilter, number> = {
      All: this.all().length,
      Confirmed: 0,
      Seated: 0,
      Completed: 0,
      NoShow: 0,
      Cancelled: 0,
    };
    for (const b of this.all()) counts[b.status]++;
    return counts;
  });

  protected readonly rows = computed(() => {
    const status = this.status();
    const query = this.search().trim().toLowerCase();
    const digits = query.replace(/\D/g, '');
    return this.all()
      .filter((b) => status === 'All' || b.status === status)
      .filter(
        (b) =>
          !query ||
          b.guestName.toLowerCase().includes(query) ||
          b.code.toLowerCase().includes(query) ||
          (digits.length > 0 && b.guestPhone.replace(/\D/g, '').includes(digits)),
      )
      .sort((a, b) => sortGroup(a) - sortGroup(b) || a.startsAt.localeCompare(b.startsAt));
  });

  protected readonly stats = computed(() => {
    const active = this.active();
    const seated = active.filter((b) => b.status === 'Seated');
    const toCome = active.filter((b) => b.status === 'Confirmed');
    const now = this.now();
    const isToday = this.isToday();
    const nextAt = toCome
      .map((b) => b.startsAt)
      .filter((startsAt) => !isToday || Date.parse(startsAt) >= now)
      .sort()[0];

    return {
      bookings: active.length,
      guests: sum(active),
      seated: seated.length,
      seatedGuests: sum(seated),
      seatedTables: new Set(seated.map((b) => b.tableId)).size,
      toCome: toCome.length,
      nextAt: nextAt ?? null,
    };
  });

  protected readonly freeTables = computed(() => {
    const tables = (this.tables.value() ?? []).filter((t) => t.isActive);
    if (!tables.length) return null;
    if (!this.isToday()) {
      const booked = new Set(this.active().map((b) => b.tableId));
      return {
        free: tables.filter((t) => !booked.has(t.id)).length,
        total: tables.length,
        until: null,
      };
    }
    const now = this.now();
    const heldUntil = holdEnd(
      now,
      this.restaurant.settings.value()?.bookingDurationMinutes ?? null,
    );
    const free = tables
      .map((table) => tableNow(table, this.active(), now, heldUntil))
      .filter((row) => !row.seated && !row.upcoming);
    const until = free
      .map((row) => row.next?.startsAt)
      .filter((startsAt) => startsAt !== undefined)
      .sort()[0];
    return { free: free.length, total: tables.length, until: until ?? null };
  });

  constructor() {
    const timer = setInterval(() => {
      this.now.set(Date.now());
      this.bookings.reload();
    }, 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected goToDay(offset: number): void {
    this.setDay(offset === 0 ? this.today() : addDays(this.day(), offset));
  }

  protected setDay(day: string | null): void {
    if (!day) return;
    void this.router.navigate([], { queryParams: { date: day === this.today() ? null : day } });
  }

  protected clearFilters(): void {
    this.status.set('All');
    this.search.set('');
  }

  protected selectStatus(value: StatusFilter | StatusFilter[] | null | undefined): void {
    if (typeof value === 'string') this.status.set(value);
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected guestLine(b: BookingResponse): string {
    return `${b.code} · ${b.source === 'WalkIn' ? 'Walk-in' : b.guestPhone}`;
  }

  protected notes(b: BookingResponse): string {
    return [b.occasion === 'None' ? null : b.occasion, b.note].filter(Boolean).join(' · ');
  }

  protected async copyCode(b: BookingResponse): Promise<void> {
    try {
      await navigator.clipboard.writeText(b.code);
      toast.info('Code copied', { description: `${b.code} is on your clipboard.` });
    } catch {
      toast.error('Couldn’t copy the code.', ERROR_TOAST);
    }
  }

  protected rowActions(b: BookingResponse): RowAction[] {
    if (b.status === 'Seated') return [ROW_ACTIONS.complete];
    if (b.status !== 'Confirmed' || !this.isToday()) return [];
    return Date.parse(b.startsAt) <= this.now()
      ? [ROW_ACTIONS.seat, ROW_ACTIONS.noShow]
      : [ROW_ACTIONS.seat];
  }

  protected async confirmCancel(close: () => void): Promise<void> {
    const b = this.cancelTarget();
    if (!b) return;
    if (await this.run(b, 'cancel')) close();
  }

  protected async run(b: BookingResponse, action: BookingAction): Promise<boolean> {
    this.pending.set(b.id);
    try {
      await firstValueFrom(this.http.post(`/api/bookings/${b.id}/${action}`, null));
      toast.success(ACTION_TITLE[action], {
        description: `${b.guestName} · ${plural(b.guests, 'guest')} at Table ${b.tableNumber}`,
      });
      this.bookings.reload();
      return true;
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)), ERROR_TOAST);
      this.bookings.reload();
      return false;
    } finally {
      this.pending.set(null);
    }
  }
}

function sum(bookings: BookingResponse[]): number {
  return bookings.reduce((total, b) => total + b.guests, 0);
}

function sortGroup(b: BookingResponse): number {
  return b.status === 'NoShow' || b.status === 'Cancelled' ? 1 : 0;
}
