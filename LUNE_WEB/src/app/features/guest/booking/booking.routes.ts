import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { BookingDraft } from './booking-draft';

const needsTime: CanActivateFn = () =>
  inject(BookingDraft).startsAt() !== null || inject(Router).parseUrl('/book');

const needsTable: CanActivateFn = () =>
  inject(BookingDraft).table() !== null || inject(Router).parseUrl('/book');

export default [
  {
    path: '',
    providers: [BookingDraft],
    children: [
      {
        path: '',
        title: 'Book a table · Lune',
        loadComponent: () => import('./date-time/date-time'),
      },
      {
        path: 'table',
        title: 'Choose your table · Lune',
        canActivate: [needsTime],
        loadComponent: () => import('./table/table'),
      },
      {
        path: 'details',
        title: 'Your details · Lune',
        canActivate: [needsTable],
        loadComponent: () => import('./details/details'),
      },
      {
        path: 'confirmed/:code',
        title: 'Booking confirmed · Lune',
        loadComponent: () => import('./confirmed/confirmed'),
      },
    ],
  },
] satisfies Routes;
