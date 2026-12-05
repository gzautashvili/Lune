import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  min,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import type { CreateReviewRequest } from '@core/api/api.types';
import {
  type ProblemDetails,
  problemErrors,
  problemMessage,
  toProblemDetails,
} from '@core/http/problem-details';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleAlert,
  lucideCircleCheck,
  lucideMessageSquare,
  lucideStar,
  lucideTicket,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { normalizeBookingCode, validBookingCode } from '@shared/booking-code';
import { FieldError } from '@shared/field-error/field-error';
import { PluralPipe } from '@shared/plural';
import { firstValueFrom } from 'rxjs';

const TEXT_MIN = 10;
const TEXT_MAX = 2000;

@Component({
  selector: 'app-review-form',
  imports: [
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmTextarea,
    FieldError,
    PluralPipe,
  ],
  providers: [
    provideIcons({
      lucideCircleAlert,
      lucideCircleCheck,
      lucideMessageSquare,
      lucideStar,
      lucideTicket,
    }),
  ],
  host: { class: 'block' },
  templateUrl: './review-form.html',
})
export class ReviewForm {
  private readonly http = inject(HttpClient);

  readonly code = input('');
  readonly idPrefix = input('review');
  readonly published = output();

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly textMin = TEXT_MIN;
  protected readonly textMax = TEXT_MAX;

  private readonly model = linkedSignal(() => ({
    bookingCode: this.code(),
    rating: 0,
    text: '',
  }));
  protected readonly reviewForm = form(this.model, (path) => {
    validBookingCode(path.bookingCode);
    min(path.rating, 1, { message: 'Choose a rating.' });
    required(path.text, { message: 'Write a few words about your visit.' });
    minLength(path.text, TEXT_MIN, { message: `Use at least ${TEXT_MIN} characters.` });
    maxLength(path.text, TEXT_MAX, { message: `Use at most ${TEXT_MAX} characters.` });
  });

  protected readonly hovered = signal(0);
  protected readonly shownRating = computed(
    () => this.hovered() || this.reviewForm.rating().value(),
  );

  protected readonly problem = signal<ProblemDetails | null>(null);
  protected readonly problemErrors = computed(() => problemErrors(this.problem()));
  protected readonly done = signal(false);
  protected readonly problemMessage = problemMessage;

  protected id(name: string): string {
    return `${this.idPrefix()}-${name}`;
  }

  protected setRating(rating: number): void {
    this.reviewForm.rating().value.set(rating);
  }

  protected async publish(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);
    await submit(this.reviewForm, async (f) => {
      const value = f().value();
      const request: CreateReviewRequest = {
        bookingCode: normalizeBookingCode(value.bookingCode),
        rating: value.rating,
        text: value.text.trim(),
      };
      try {
        await firstValueFrom(this.http.post('/api/reviews', request));
        this.done.set(true);
        this.published.emit();
      } catch (e) {
        this.problem.set(toProblemDetails(e));
      }
      return undefined;
    });
  }
}
