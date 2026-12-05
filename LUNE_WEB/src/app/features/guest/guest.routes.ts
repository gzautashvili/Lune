import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Lune · French bistro in Tbilisi',
    loadComponent: () => import('./home/home'),
  },
  {
    path: 'menu',
    title: 'Menu · Lune',
    loadComponent: () => import('./menu/menu'),
  },
  {
    path: 'my-booking',
    title: 'My booking · Lune',
    loadComponent: () => import('./my-booking/my-booking'),
  },
  {
    path: 'reviews',
    title: 'Reviews · Lune',
    loadComponent: () => import('./reviews/reviews'),
  },
  {
    path: 'book',
    loadChildren: () => import('./booking/booking.routes'),
  },
  {
    path: '**',
    title: 'Page not found · Lune',
    loadComponent: () => import('./not-found/not-found'),
  },
] satisfies Routes;
