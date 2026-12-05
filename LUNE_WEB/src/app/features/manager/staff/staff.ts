import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormField,
  type FieldTree,
  type ValidationError,
  email,
  form,
  maxLength,
  minLength,
  pattern,
  required,
  submit,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleAlert,
  lucideLock,
  lucideMail,
  lucidePhone,
  lucideUser,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { firstValueFrom } from 'rxjs';
import type { CreateHostRequest, StaffResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';

const EMPTY: CreateHostRequest = { fullName: '', email: '', phoneNumber: '', password: '' };

@Component({
  selector: 'app-staff',
  imports: [
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmAvatarImports,
    HlmBadge,
    HlmButton,
    HlmInput,
    HlmLabel,
  ],
  providers: [provideIcons({ lucideCircleAlert, lucideLock, lucideMail, lucidePhone, lucideUser })],
  templateUrl: './staff.html',
})
export default class Staff {
  private readonly http = inject(HttpClient);

  protected readonly staff = httpResource<StaffResponse[]>(() => '/api/staff');
  protected readonly people = computed(() => {
    const list = this.staff.hasValue() ? this.staff.value() : [];
    return [...list].sort(
      (a, b) =>
        Number(b.role === 'Manager') - Number(a.role === 'Manager') ||
        a.fullName.localeCompare(b.fullName),
    );
  });

  private readonly model = signal<CreateHostRequest>({ ...EMPTY });
  protected readonly hostForm = form(this.model, (path) => {
    required(path.fullName, { message: 'Enter the full name.' });
    maxLength(path.fullName, 100, { message: 'Use at most 100 characters.' });
    required(path.email, { message: 'Enter an email.' });
    email(path.email, { message: 'Enter a valid email.' });
    maxLength(path.email, 256, { message: 'Use at most 256 characters.' });
    required(path.phoneNumber, { message: 'Enter a phone number.' });
    pattern(path.phoneNumber, /^\+[1-9][0-9]{7,14}$/, {
      message: 'Use the international format, for example +995555123456.',
    });
    required(path.password, { message: 'Enter a password.' });
    minLength(path.password, 8, { message: 'Use at least 8 characters.' });
    maxLength(path.password, 100, { message: 'Use at most 100 characters.' });
  });

  protected readonly problem = signal<string | null>(null);

  protected initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  protected async create(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);
    await submit(this.hostForm, async (f) => {
      const value = f().value();
      const request: CreateHostRequest = {
        fullName: value.fullName.trim(),
        email: value.email.trim(),
        phoneNumber: value.phoneNumber.trim(),
        password: value.password,
      };
      try {
        await firstValueFrom(this.http.post('/api/staff', request));
        toast.success(`${request.fullName} can now log in as a host.`);
        this.hostForm().reset({ ...EMPTY });
        this.staff.reload();
        return undefined;
      } catch (e) {
        const problem = toProblemDetails(e);
        if (problem.status === 409) {
          return {
            kind: 'server',
            message: problemMessage(problem),
            fieldTree: this.hostForm.email,
          };
        }
        const errors = this.fieldErrors(problem.errors ?? {});
        if (!errors.length) this.problem.set(problemMessage(problem));
        return errors;
      }
    });
  }

  private fieldErrors(errors: Record<string, string[]>): ValidationError.WithOptionalFieldTree[] {
    const result: ValidationError.WithOptionalFieldTree[] = [];
    for (const [key, messages] of Object.entries(errors)) {
      const name = (key.charAt(0).toLowerCase() + key.slice(1)) as keyof CreateHostRequest;
      const fieldTree = this.hostForm[name] as FieldTree<unknown> | undefined;
      if (fieldTree) {
        for (const message of messages) result.push({ kind: 'server', message, fieldTree });
      }
    }
    return result;
  }
}
