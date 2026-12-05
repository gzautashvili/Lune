import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import type { BookingResponse, TableAvailability } from '@core/api/api.types';
import { toast } from '@spartan-ng/brain/sonner';
import { firstValueFrom } from 'rxjs';
import { BookingDraft } from './booking-draft';
import { ERROR_TOAST } from '@core/toast/error-toast';

const needsTime: CanActivateFn = () => {
  const draft = inject(BookingDraft);
  return draft.startsAt() !== null || inject(Router).parseUrl(draft.basePath());
};

const needsTable: CanActivateFn = () => {
  const draft = inject(BookingDraft);
  return draft.table() !== null || inject(Router).parseUrl(draft.basePath());
};

const newBooking: CanActivateFn = () => {
  const draft = inject(BookingDraft);
  if (draft.original()) draft.reset();
  return true;
};

const changeBooking: CanActivateFn = async (route) => {
  const draft = inject(BookingDraft);
  const http = inject(HttpClient);
  const router = inject(Router);
  const code = String(route.paramMap.get('code') ?? '').toUpperCase();
  const back = router.createUrlTree(['/my-booking'], { queryParams: { code } });

  try {
    const booking = await firstValueFrom(
      http.get<BookingResponse>(`/api/bookings/code/${encodeURIComponent(code)}`),
    );
    if (booking.status !== 'Confirmed') {
      toast.error('This booking can’t be changed any more.', ERROR_TOAST);
      return back;
    }
    const tables = await firstValueFrom(
      http.get<TableAvailability[]>('/api/bookings/tables', {
        params: { startsAt: booking.startsAt, guests: booking.guests, exceptBookingId: booking.id },
      }),
    );
    draft.startChange(booking, tables.find((table) => table.status === 'Yours') ?? null);
    return true;
  } catch {
    toast.error('The booking couldn’t be loaded. Please try again.', ERROR_TOAST);
    return back;
  }
};

export default [
  {
    path: '',
    providers: [BookingDraft],
    children: [
      {
        path: 'change/:code',
        canActivate: [changeBooking],
        children: [
          {
            path: '',
            title: 'Change your booking · Lune',
            loadComponent: () => import('./date-time/date-time'),
          },
          {
            path: 'table',
            title: 'Choose your table · Lune',
            canActivate: [needsTime],
            loadComponent: () => import('./table/table'),
          },
        ],
      },
      {
        path: '',
        canActivate: [newBooking],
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
    ],
  },
] satisfies Routes;
