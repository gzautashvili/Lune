import { Component, inject, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLock, lucideLogIn, lucideMail, lucideMoon } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { AuthService } from '@core/auth/auth.service';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';

@Component({
  selector: 'app-login',
  imports: [FormField, NgIcon, HlmButton, HlmInput, HlmLabel],
  providers: [provideIcons({ lucideLock, lucideLogIn, lucideMail, lucideMoon })],
  templateUrl: './login.html',
})
export default class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly error = signal<string | null>(null);
  protected readonly loginForm = form(signal({ email: '', password: '' }), (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.password, { message: 'Enter your password.' });
  });

  protected async logIn(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set(null);

    await submit(this.loginForm, async (f) => {
      try {
        await this.auth.login(f().value());
        await this.router.navigate(['/staff']);
      } catch (e) {
        this.error.set(problemMessage(toProblemDetails(e)));
      }
      return undefined;
    });
  }
}
