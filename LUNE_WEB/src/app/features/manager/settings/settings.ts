import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import {
  FormField,
  type FieldTree,
  type ValidationError,
  email,
  form,
  max,
  maxLength,
  min,
  required,
  submit,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideCheck,
  lucideCircleAlert,
  lucideClock,
  lucideInfo,
  lucideMail,
  lucideMapPin,
  lucidePencil,
  lucideUsers,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { PhoneInput } from '@shared/phone-input/phone-input';
import { validPhone } from '@shared/phone-input/phone';
import { firstValueFrom } from 'rxjs';
import type { SettingsResponse, UpdateSettingsRequest } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService, formatDuration } from '@core/restaurant/restaurant.service';

interface SettingsModel {
  name: string;
  address: string;
  phone: string;
  email: string;
  opensAt: string;
  closesAt: string;
  bookingDurationMinutes: number;
  bookingIntervalMinutes: number;
  minMinutesAhead: number;
  maxDaysAhead: number;
  maxGuests: number;
  changeDeadlineHours: number;
}

type NumberKey = {
  [K in keyof SettingsModel]: SettingsModel[K] extends number ? K : never;
}[keyof SettingsModel];

const POLICY_FIELDS: { key: NumberKey; label: string; min: number; max: number }[] = [
  { key: 'bookingDurationMinutes', label: 'Booking length (min)', min: 60, max: 240 },
  { key: 'bookingIntervalMinutes', label: 'Start every (min)', min: 15, max: 60 },
  { key: 'minMinutesAhead', label: 'Book at least (min ahead)', min: 0, max: 1440 },
  { key: 'maxDaysAhead', label: 'Book up to (days ahead)', min: 1, max: 365 },
  { key: 'maxGuests', label: 'Max guests', min: 1, max: 20 },
  { key: 'changeDeadlineHours', label: 'Change deadline (hours)', min: 0, max: 72 },
];

const EMPTY: SettingsModel = {
  name: '',
  address: '',
  phone: '',
  email: '',
  opensAt: '12:00',
  closesAt: '23:00',
  bookingDurationMinutes: 120,
  bookingIntervalMinutes: 30,
  minMinutesAhead: 60,
  maxDaysAhead: 30,
  maxGuests: 10,
  changeDeadlineHours: 24,
};

@Component({
  selector: 'app-settings',
  imports: [
    PhoneInput,
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
  ],
  providers: [
    provideIcons({
      lucideCalendar,
      lucideCheck,
      lucideCircleAlert,
      lucideClock,
      lucideInfo,
      lucideMail,
      lucideMapPin,
      lucidePencil,
      lucideUsers,
    }),
  ],
  templateUrl: './settings.html',
})
export default class Settings {
  private readonly http = inject(HttpClient);
  protected readonly restaurant = inject(RestaurantService);

  protected readonly policyFields = POLICY_FIELDS;

  private readonly model = linkedSignal<SettingsModel>(() => {
    const settings = this.restaurant.settings.hasValue() ? this.restaurant.settings.value() : null;
    return settings ? toModel(settings) : { ...EMPTY };
  });

  protected readonly settingsForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter the restaurant’s name.' });
    maxLength(path.name, 100, { message: 'Use at most 100 characters.' });
    required(path.address, { message: 'Enter the address.' });
    maxLength(path.address, 300, { message: 'Use at most 300 characters.' });
    required(path.phone, { message: 'Enter a phone number.' });
    validPhone(path.phone);
    required(path.email, { message: 'Enter an email.' });
    email(path.email, { message: 'Enter a valid email.' });
    maxLength(path.email, 256, { message: 'Use at most 256 characters.' });
    for (const field of POLICY_FIELDS) {
      required(path[field.key], { message: 'Enter a number.' });
      min(path[field.key], field.min, { message: `Use ${field.min} or more.` });
      max(path[field.key], field.max, { message: `Use ${field.max} or less.` });
    }
  });

  protected readonly problem = signal<string | null>(null);

  protected readonly times = computed(() => {
    const step = [15, 30, 60].includes(this.model().bookingIntervalMinutes)
      ? this.model().bookingIntervalMinutes
      : 30;
    const list: string[] = [];
    for (let minutes = 0; minutes < 24 * 60; minutes += step) list.push(toHhmm(minutes));
    const { opensAt, closesAt } = this.model();
    return [...new Set([...list, opensAt, closesAt])].sort();
  });

  protected readonly opensHint = computed(() => {
    const step = this.model().bookingIntervalMinutes;
    const second = [15, 30, 60].includes(step) ? toHhmm(12 * 60 + step) : '12:30';
    return `Must fall on the booking interval (12:00 or ${second})`;
  });

  protected readonly preview = computed(() => {
    const m = this.model();
    const opens = toMinutes(m.opensAt);
    const closes = toMinutes(m.closesAt);
    const step = m.bookingIntervalMinutes > 0 ? m.bookingIntervalMinutes : 1;
    const room = closes - (m.bookingDurationMinutes || 0) - opens;
    const lastStart = opens + Math.floor(room / step) * step;
    const guests = m.maxGuests === 1 ? '1 guest' : `1 – ${m.maxGuests} guests`;
    return {
      hours: `Open every day ${m.opensAt} – ${m.closesAt}`,
      tables:
        lastStart >= opens
          ? `Tables every ${m.bookingIntervalMinutes} min, ${m.opensAt} – ${toHhmm(lastStart)}`
          : 'No booking fits in the opening hours',
      guests: `${guests}, ${formatDuration(m.bookingDurationMinutes || 0)} per table`,
      ahead: aheadText(m.minMinutesAhead, m.maxDaysAhead),
      change:
        m.changeDeadlineHours > 0
          ? `Change or cancel up to ${m.changeDeadlineHours} h before`
          : 'Change or cancel any time before',
    };
  });

  protected readonly canSave = computed(
    () =>
      this.restaurant.settings.hasValue() &&
      this.settingsForm().dirty() &&
      !this.settingsForm().submitting(),
  );

  protected pickTime(key: 'opensAt' | 'closesAt', value: string | null | undefined): void {
    if (!value) return;
    this.settingsForm[key]().value.set(value);
    this.settingsForm[key]().markAsDirty();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);
    await submit(this.settingsForm, async (f) => {
      const m = f().value();
      const request: UpdateSettingsRequest = {
        ...m,
        name: m.name.trim(),
        address: m.address.trim(),
        phone: m.phone.trim(),
        email: m.email.trim(),
        opensAt: `${m.opensAt}:00`,
        closesAt: `${m.closesAt}:00`,
      };
      try {
        await firstValueFrom(this.http.put('/api/manager/settings', request));
        toast.success('Settings are saved.');
        this.restaurant.settings.reload();
        return undefined;
      } catch (e) {
        const problem = toProblemDetails(e);
        const errors = this.fieldErrors(problem.errors ?? {});
        if (!errors.length) this.problem.set(problemMessage(problem));
        return errors;
      }
    });
  }

  private fieldErrors(errors: Record<string, string[]>): ValidationError.WithOptionalFieldTree[] {
    const result: ValidationError.WithOptionalFieldTree[] = [];
    const unmatched: string[] = [];
    for (const [key, messages] of Object.entries(errors)) {
      const name = (key.charAt(0).toLowerCase() + key.slice(1)) as keyof SettingsModel;
      const fieldTree = this.settingsForm[name] as FieldTree<unknown> | undefined;
      for (const message of messages) {
        if (fieldTree) result.push({ kind: 'server', message, fieldTree });
        else unmatched.push(message);
      }
    }
    if (unmatched.length) this.problem.set(unmatched.join(' '));
    return result;
  }
}

function toModel(s: SettingsResponse): SettingsModel {
  return {
    name: s.name,
    address: s.address,
    phone: s.phone,
    email: s.email,
    opensAt: s.opensAt.slice(0, 5),
    closesAt: s.closesAt.slice(0, 5),
    bookingDurationMinutes: s.bookingDurationMinutes,
    bookingIntervalMinutes: s.bookingIntervalMinutes,
    minMinutesAhead: s.minMinutesAhead,
    maxDaysAhead: s.maxDaysAhead,
    maxGuests: s.maxGuests,
    changeDeadlineHours: s.changeDeadlineHours,
  };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function aheadText(minMinutes: number, maxDays: number): string {
  const days = maxDays === 1 ? '1 day' : `${maxDays} days`;
  if (!minMinutes) return `Book up to ${days} ahead`;
  const from =
    minMinutes % 60 === 0
      ? `${minMinutes / 60} ${minMinutes === 60 ? 'hour' : 'hours'}`
      : `${minMinutes} min`;
  return `Book ${from} to ${days} ahead`;
}
