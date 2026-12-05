import { Routes } from '@angular/router';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'settings' },
  {
    path: 'settings',
    title: 'Settings · Lune',
    loadComponent: () => import('./settings/settings'),
  },
] satisfies Routes;
