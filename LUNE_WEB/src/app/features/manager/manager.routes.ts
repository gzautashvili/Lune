import { Routes } from '@angular/router';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'settings' },
  {
    path: 'menu/categories',
    title: 'Categories · Lune',
    loadComponent: () => import('./categories/categories'),
  },
  {
    path: 'menu',
    title: 'Menu · Lune',
    loadComponent: () => import('./menu/menu'),
  },
  {
    path: 'tables',
    title: 'Tables · Lune',
    loadComponent: () => import('./tables/tables'),
  },
  {
    path: 'staff',
    title: 'Staff · Lune',
    loadComponent: () => import('./staff/staff'),
  },
  {
    path: 'reviews',
    title: 'Reviews · Lune',
    loadComponent: () => import('./reviews/reviews'),
  },
  {
    path: 'settings',
    title: 'Settings · Lune',
    loadComponent: () => import('./settings/settings'),
  },
] satisfies Routes;
