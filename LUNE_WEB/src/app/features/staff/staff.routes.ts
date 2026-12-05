import { Routes } from '@angular/router';
import { managerGuard } from '@core/auth/auth.guards';

export default [
  { path: '', title: 'Day sheet · Lune', loadComponent: () => import('./day-sheet/day-sheet') },
  { path: 'walk-in', title: 'Walk-in · Lune', loadComponent: () => import('./walk-in/walk-in') },
  { path: 'tables', title: 'Tables · Lune', loadComponent: () => import('./tables/tables') },
  {
    path: 'manager',
    canMatch: [managerGuard],
    loadChildren: () => import('@features/manager/manager.routes'),
  },
] satisfies Routes;
