import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const staffGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() || inject(Router).createUrlTree(['/staff/login']);
};

export const managerGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  return auth.isManager() || inject(Router).createUrlTree(['/staff']);
};

export const guestOnlyGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  return !auth.isLoggedIn() || inject(Router).createUrlTree(['/staff']);
};
