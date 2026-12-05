import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideMoon } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-guest-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, HlmButton],
  providers: [provideIcons({ lucideMoon, lucideCalendar })],
  templateUrl: './guest-layout.html',
})
export class GuestLayout {
  protected readonly links = [
    { path: '/menu', label: 'Menu' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/my-booking', label: 'My booking' },
  ];
}
