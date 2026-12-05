import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideMenu, lucideMoon } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { SiteFooter } from './site-footer';

@Component({
  selector: 'app-guest-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgIcon,
    HlmButton,
    HlmSheetImports,
    SiteFooter,
  ],
  providers: [provideIcons({ lucideMoon, lucideCalendar, lucideMenu })],
  templateUrl: './guest-layout.html',
})
export class GuestLayout {
  protected readonly links = [
    { path: '/menu', label: 'Menu' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/my-booking', label: 'My booking' },
  ];
}
