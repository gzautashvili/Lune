import { Routes } from '@angular/router';
import { managerGuard } from '@core/auth/auth.guards';

export default [
  { path: '', title: 'Day sheet · Lune', loadComponent: () => import('./day-sheet/day-sheet') },
  {
    path: 'manager',
    canMatch: [managerGuard],
    loadChildren: () => import('@features/manager/manager.routes'),
  },
] satisfies Routes;
