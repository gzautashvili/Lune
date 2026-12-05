import { HttpClient } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideLock, lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { firstValueFrom } from 'rxjs';
import type { ChangePasswordRequest } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';

const MIN = 8;
const MAX = 100;

@Component({
  selector: 'app-change-password-form',
  imports: [FormField, NgIcon, HlmAlertImports, HlmButton, HlmDialogImports, HlmInput, HlmLabel],
  providers: [provideIcons({ lucideCircleAlert, lucideLock, lucideX })],
  templateUrl: './change-password-form.html',
})
export class ChangePasswordForm {
  private readonly http = inject(HttpClient);

  readonly done = output();

  protected readonly currentError = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly passwordForm = form(
    signal({ currentPassword: '', newPassword: '', repeatPassword: '' }),
    (path) => {
      required(path.currentPassword, { message: 'Enter your current password.' });
      required(path.newPassword, { message: 'Enter a new password.' });
      minLength(path.newPassword, MIN, { message: `Use at least ${MIN} characters.` });
      maxLength(path.newPassword, MAX, { message: `Use at most ${MAX} characters.` });
      validate(path.newPassword, ({ value, valueOf }) =>
        value() && value() === valueOf(path.currentPassword)
          ? { kind: 'same', message: 'Use a password different from the current one.' }
          : null,
      );
      required(path.repeatPassword, { message: 'Repeat the new password.' });
      validate(path.repeatPassword, ({ value, valueOf }) =>
        value() && value() !== valueOf(path.newPassword)
          ? { kind: 'mismatch', message: 'The passwords don’t match.' }
          : null,
      );
    },
  );

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.currentError.set(null);
    this.error.set(null);

    await submit(this.passwordForm, async (f) => {
      const { currentPassword, newPassword } = f().value();
      const body: ChangePasswordRequest = { currentPassword, newPassword };
      try {
        await firstValueFrom(this.http.post('/api/auth/change-password', body));
        toast.success('Your password is changed.');
        this.done.emit();
      } catch (e) {
        const problem = toProblemDetails(e);
        const errors = Object.values(problem.errors ?? {}).flat();
        if (problem.status === 400 && !errors.length) {
          this.currentError.set(problemMessage(problem));
        } else {
          this.error.set(errors[0] ?? problemMessage(problem));
        }
      }
      return undefined;
    });
  }
}
