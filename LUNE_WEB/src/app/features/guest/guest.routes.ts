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
] satisfies Routes;
