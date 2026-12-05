import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet, formatDate } from '@angular/common';
import { FormField, email, form, maxLength, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import type { BookingCreatedResponse, CreateBookingRequest, Occasion } from '@core/api/api.types';
import {
  type ProblemDetails,
  problemErrors,
  problemMessage,
  toProblemDetails,
} from '@core/http/problem-details';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideCircleCheck,
  lucideCircleAlert,
  lucideMail,
  lucideUser,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { FieldError } from '@shared/field-error/field-error';
import { PhoneInput } from '@shared/phone-input/phone-input';
import { validPhone } from '@shared/phone-input/phone';
import { plural } from '@shared/plural';
import { firstValueFrom } from 'rxjs';
import { BookingDraft } from '../booking-draft';
import { BookingBar } from '../booking-bar';
import { BookingHeader } from '../booking-header';
import { BookingSummary } from '../booking-summary';

const OCCASIONS: Occasion[] = ['None', 'Birthday', 'Anniversary', 'Business'];
const NOTE_MAX = 500;

@Component({
  selector: 'app-details',
  imports: [
    NgTemplateOutlet,
    PhoneInput,
    FieldError,
    RouterLink,
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmTextarea,
    HlmToggleGroupImports,
    BookingHeader,
    BookingSummary,
    BookingBar,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideCircleCheck,
      lucideCircleAlert,
      lucideMail,
      lucideUser,
    }),
  ],
  templateUrl: './details.html',
})
export default class Details {
  protected readonly draft = inject(BookingDraft);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  protected readonly occasions = OCCASIONS;
  protected readonly noteMax = NOTE_MAX;

  protected readonly detailsForm = form(this.draft.details, (path) => {
    required(path.guestName, { message: 'Enter your name.' });
    maxLength(path.guestName, 100, { message: 'Use at most 100 characters.' });
    required(path.guestPhone, { message: 'Enter your phone number.' });
    validPhone(path.guestPhone);
    required(path.guestEmail, { message: 'Enter your email.' });
    email(path.guestEmail, { message: 'Enter a valid email.' });
    maxLength(path.guestEmail, 256, { message: 'Use at most 256 characters.' });
    maxLength(path.note, NOTE_MAX, { message: `Use at most ${NOTE_MAX} characters.` });
  });

  protected readonly problem = signal<ProblemDetails | null>(null);
  protected readonly problemErrors = computed(() => problemErrors(this.problem()));

  protected readonly barText = computed(() => {
    const startsAt = this.draft.startsAt();
    const table = this.draft.table();
    if (!startsAt || !table) return '';
    return [
      formatDate(startsAt, 'EEE, d MMM · HH:mm', 'en-US', 'UTC'),
      plural(this.draft.guests(), 'guest'),
      `Table ${table.number}`,
    ].join(' · ');
  });

  protected forgetGuest(): void {
    this.draft.forgetGuest();
    this.detailsForm().reset();
  }

  protected selectOccasion(value: unknown): void {
    if (typeof value === 'string' && OCCASIONS.includes(value as Occasion)) {
      this.detailsForm.occasion().value.set(value as Occasion);
    }
  }

  protected async confirm(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);

    const startsAt = this.draft.startsAt();
    const table = this.draft.table();
    if (!startsAt || !table) return;

    await submit(this.detailsForm, async (f) => {
      const details = f().value();
      const request: CreateBookingRequest = {
        startsAt,
        guests: this.draft.guests(),
        tableId: table.tableId,
        guestName: details.guestName.trim(),
        guestPhone: details.guestPhone.trim(),
        guestEmail: details.guestEmail.trim(),
        occasion: details.occasion,
        note: details.note.trim() || null,
      };
      try {
        const created = await firstValueFrom(
          this.http.post<BookingCreatedResponse>('/api/bookings', request),
        );
        this.draft.rememberGuest(details);
        this.draft.reset();
        await this.router.navigate(['/book/confirmed', created.code], { replaceUrl: true });
      } catch (e) {
        this.problem.set(toProblemDetails(e));
      }
      return undefined;
    });
  }

  protected readonly problemMessage = problemMessage;
}
