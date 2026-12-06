import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArmchair,
  lucideCircleAlert,
  lucideInfo,
  lucideMinus,
  lucidePlus,
  lucideUser,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { PhoneInput } from '@shared/phone-input/phone-input';
import { validPhone } from '@shared/phone-input/phone';
import { firstValueFrom } from 'rxjs';
import type { BookingCreatedResponse, CreateWalkInRequest } from '@core/api/api.types';
import {
  type ProblemDetails,
  problemErrors,
  problemMessage,
  toProblemDetails,
} from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { hhmm } from '@core/time/local-time';
import { FieldError } from '@shared/field-error/field-error';
import type { FloorPlanSpot } from '@shared/floor-plan/floor-plan';
import { PluralPipe } from '@shared/plural';
import { RoomLegend } from '../room-legend';
import { RoomNow, spotBase } from '../room-now';
import { RoomPanel } from '../room-panel';

const NOTE_MAX = 500;
const DEFAULT_GUESTS = 2;
const EMPTY_DETAILS = { guestName: '', guestPhone: '', note: '' };

@Component({
  selector: 'app-walk-in',
  imports: [
    PhoneInput,
    DatePipe,
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSeparator,
    HlmTextarea,
    FieldError,
    PluralPipe,
    RoomLegend,
    RoomPanel,
  ],
  providers: [
    RoomNow,
    provideIcons({
      lucideArmchair,
      lucideCircleAlert,
      lucideInfo,
      lucideMinus,
      lucidePlus,
      lucideUser,
    }),
  ],
  templateUrl: './walk-in.html',
})
export default class WalkIn {
  private readonly http = inject(HttpClient);
  private readonly restaurant = inject(RestaurantService);
  protected readonly room = inject(RoomNow);

  readonly table = input<string>();

  protected readonly noteMax = NOTE_MAX;

  protected readonly guests = signal(DEFAULT_GUESTS);
  protected readonly maxGuests = computed(
    () => this.restaurant.settings.value()?.maxGuests ?? this.guests(),
  );

  protected readonly spots = computed(() => {
    const guests = this.guests();
    return this.room.rows().map(({ table, seated, upcoming }): FloorPlanSpot => {
      const base = spotBase(table);
      if (!table.isActive) {
        return { ...base, look: 'unavailable', state: 'closed', pickable: false };
      }
      if (seated) {
        return {
          ...base,
          look: 'seated',
          state: 'seated now',
          pickable: false,
          tag: { text: `Seated · till ${hhmm(seated.endsAt)}`, tone: 'seated' },
        };
      }
      if (upcoming) {
        return {
          ...base,
          look: 'upcoming',
          state: 'busy',
          pickable: false,
          tag: { text: `Booked ${hhmm(upcoming.startsAt)}`, tone: 'upcoming' },
        };
      }
      if (table.seats < guests) {
        return {
          ...base,
          look: 'unavailable',
          state: `too small for ${guests} guests`,
          pickable: false,
        };
      }
      return { ...base, look: 'free', state: 'free · click to choose', pickable: true };
    });
  });

  protected readonly freeCount = computed(() => this.spots().filter((s) => s.pickable).length);

  protected readonly selectedId = linkedSignal<FloorPlanSpot[], string | null>({
    source: this.spots,
    computation: (spots, previous) => {
      const current = previous?.value ?? this.table();
      if (current && spots.some((s) => s.tableId === current && s.pickable)) return current;
      return bestFit(spots)?.tableId ?? null;
    },
  });
  protected readonly selected = computed(
    () => this.spots().find((s) => s.tableId === this.selectedId()) ?? null,
  );

  private readonly details = signal({ ...EMPTY_DETAILS });
  protected readonly walkInForm = form(this.details, (path) => {
    required(path.guestName, { message: 'Enter the guest’s name.' });
    maxLength(path.guestName, 100, { message: 'Use at most 100 characters.' });
    required(path.guestPhone, { message: 'Enter a phone number.' });
    validPhone(path.guestPhone);
    maxLength(path.note, NOTE_MAX, { message: `Use at most ${NOTE_MAX} characters.` });
  });

  protected readonly problem = signal<ProblemDetails | null>(null);
  protected readonly problemErrors = computed(() => problemErrors(this.problem()));
  protected readonly problemMessage = problemMessage;

  protected changeGuests(step: number): void {
    this.guests.update((g) => Math.min(this.maxGuests(), Math.max(1, g + step)));
  }

  protected async seat(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);

    await submit(this.walkInForm, async (f) => {
      const table = this.selected();
      if (!table?.pickable) {
        this.problem.set({ title: 'Choose a free table on the plan.' });
        return undefined;
      }
      const details = f().value();
      const request: CreateWalkInRequest = {
        guestName: details.guestName.trim(),
        guestPhone: details.guestPhone.trim(),
        guests: this.guests(),
        tableId: table.tableId,
        note: details.note.trim() || null,
      };
      try {
        await firstValueFrom(
          this.http.post<BookingCreatedResponse>('/api/bookings/walk-in', request),
        );
        toast.success(`${request.guestName} is seated at Table ${table.number}.`);
        this.walkInForm().reset({ ...EMPTY_DETAILS });
        this.guests.set(DEFAULT_GUESTS);
      } catch (e) {
        this.problem.set(toProblemDetails(e));
      }
      this.room.refresh();
      return undefined;
    });
  }
}

function bestFit(spots: FloorPlanSpot[]): FloorPlanSpot | undefined {
  return spots
    .filter((s) => s.pickable)
    .sort((a, b) => a.seats - b.seats || a.number - b.number)[0];
}
