import { HttpClient } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  form,
  maxLength,
  minLength,
  required,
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
import {
  firstProblemMessage,
  problemErrors,
  problemMessage,
  toProblemDetails,
} from '@core/http/problem-details';
import { FieldError } from '@shared/field-error/field-error';

const MIN = 8;
const MAX = 100;

@Component({
  selector: 'app-change-password-form',
  imports: [
    FieldError,
    FormField,
    FormRoot,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
  ],
  providers: [provideIcons({ lucideCircleAlert, lucideLock, lucideX })],
  templateUrl: './change-password-form.html',
})
export class ChangePasswordForm {
  private readonly http = inject(HttpClient);

  readonly done = output();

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
    {
      submission: {
        action: async (f) => {
          this.error.set(null);
          const { currentPassword, newPassword } = f().value();
          const body: ChangePasswordRequest = { currentPassword, newPassword };
          try {
            await firstValueFrom(this.http.post('/api/auth/change-password', body));
            toast.success('Your password is changed.');
            this.done.emit();
          } catch (e) {
            const problem = toProblemDetails(e);
            if (problem.status === 400 && !problemErrors(problem).length) {
              return {
                kind: 'server',
                message: problemMessage(problem),
                fieldTree: f.currentPassword,
              };
            }
            this.error.set(firstProblemMessage(problem));
          }
          return undefined;
        },
        onInvalid: () => this.error.set(null),
      },
    },
  );
}
