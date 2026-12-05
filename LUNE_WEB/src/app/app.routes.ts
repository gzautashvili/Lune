import { Routes } from '@angular/router';
import { guestOnlyGuard, staffGuard } from '@core/auth/auth.guards';
import { GuestLayout } from '@layout/guest-layout/guest-layout';
import { StaffLayout } from '@layout/staff-layout/staff-layout';

export const routes: Routes = [
  {
    path: 'staff/login',
    title: 'Staff login · Lune',
    canMatch: [guestOnlyGuard],
    loadComponent: () => import('@features/staff/login/login'),
  },
  {
    path: 'staff',
    component: StaffLayout,
    canMatch: [staffGuard],
    loadChildren: () => import('@features/staff/staff.routes'),
  },
  {
    path: '',
    component: GuestLayout,
    loadChildren: () => import('@features/guest/guest.routes'),
  },
  { path: '**', redirectTo: '' },
];
