import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Lune · French bistro in Tbilisi',
    loadComponent: () => import('./home/home'),
  },
] satisfies Routes;
