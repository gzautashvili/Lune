import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArmchair,
  lucideChevronLeft,
  lucideChevronRight,
  lucideCircleCheck,
  lucideCopy,
  lucideEllipsis,
  lucidePencil,
  lucideSearch,
  lucideUser,
  lucideUserX,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { firstValueFrom } from 'rxjs';
import type { BookingResponse, BookingStatus, TableResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { StatusBadge } from '@shared/status-badge/status-badge';
import { EditBookingForm } from './edit-booking/edit-booking-form';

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

const ACTION_DONE: Record<BookingAction, string> = {
  seat: 'is seated',
  complete: 'has left — the visit is completed',
  'no-show': 'is marked as no-show',
  cancel: 'is cancelled',
};

const DAY_MS = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-day-sheet',
  imports: [
    DatePipe,
    RouterLink,
    NgIcon,
    HlmButton,
    HlmInput,
    HlmTooltip,
    HlmAlertDialogImports,
    HlmDialogImports,
    EditBookingForm,
    HlmDropdownMenuImports,
    HlmToggleGroupImports,
    StatusBadge,
  ],
  providers: [
    provideIcons({
      lucideArmchair,
      lucideChevronLeft,
      lucideChevronRight,
      lucideCircleCheck,
      lucideCopy,
      lucideEllipsis,
      lucidePencil,
      lucideSearch,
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
  protected readonly today = computed(() => toDay(this.now()));
  protected readonly day = computed(() => {
    const date = this.date();
    return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : this.today();
  });
  protected readonly isToday = computed(() => this.day() === this.today());

  protected readonly bookings = httpResource<BookingResponse[]>(() => ({
    url: '/api/bookings',
    params: { date: this.day() },
  }));
  private readonly tables = httpResource<TableResponse[]>(() => '/api/tables');

  protected readonly status = signal<StatusFilter>('All');
  protected readonly search = signal('');
  protected readonly pending = signal<string | null>(null);
  protected readonly menuFor = signal<string | null>(null);
  protected readonly cancelTarget = signal<BookingResponse | null>(null);
  private readonly cancelDialog = viewChild.required(HlmAlertDialog);
  protected readonly editTarget = signal<BookingResponse | null>(null);
  private readonly editDialog = viewChild.required<HlmDialog>('editDialog');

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

  protected readonly nextStart = computed(() => {
    const now = this.now();
    const upcoming = this.active()
      .filter((b) => b.status === 'Confirmed' && Date.parse(b.startsAt) >= now)
      .map((b) => b.startsAt)
      .sort();
    return upcoming[0] ?? null;
  });

  protected readonly stats = computed(() => {
    const active = this.active();
    const seated = active.filter((b) => b.status === 'Seated');
    const toCome = active.filter((b) => b.status === 'Confirmed');
    const firstToCome = toCome.map((b) => b.startsAt).sort()[0];
    const nextAt = this.isToday() ? this.nextStart() : firstToCome;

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
    const now = this.now();
    const taken = new Set(
      this.active()
        .filter(
          (b) =>
            b.status === 'Seated' ||
            (b.status === 'Confirmed' &&
              Date.parse(b.startsAt) <= now &&
              Date.parse(b.endsAt) > now),
        )
        .map((b) => b.tableId),
    );
    const free = tables.filter((t) => !taken.has(t.id));
    const freeIds = new Set(free.map((t) => t.id));
    const until = this.active()
      .filter(
        (b) => b.status === 'Confirmed' && freeIds.has(b.tableId) && Date.parse(b.startsAt) > now,
      )
      .map((b) => b.startsAt)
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
    const date =
      offset === 0 ? undefined : toDay(Date.parse(`${this.day()}T00:00:00Z`) + offset * DAY_MS);
    void this.router.navigate([], { queryParams: { date: date === this.today() ? null : date } });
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
      toast.success(`Copied ${b.code}.`);
    } catch {
      toast.error('Couldn’t copy the code.');
    }
  }

  protected askEdit(b: BookingResponse): void {
    this.editTarget.set(b);
    this.editDialog().open();
  }

  protected edited(): void {
    this.bookings.reload();
  }

  protected askCancel(b: BookingResponse): void {
    this.cancelTarget.set(b);
    this.cancelDialog().open();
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
      toast.success(`${b.guestName} ${ACTION_DONE[action]}.`);
      this.bookings.reload();
      return true;
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)));
      this.bookings.reload();
      return false;
    } finally {
      this.pending.set(null);
    }
  }
}

function toDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function sum(bookings: BookingResponse[]): number {
  return bookings.reduce((total, b) => total + b.guests, 0);
}

function sortGroup(b: BookingResponse): number {
  return b.status === 'NoShow' || b.status === 'Cancelled' ? 1 : 0;
}
