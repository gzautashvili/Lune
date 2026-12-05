import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideChevronRight,
  lucideClock,
  lucideMapPin,
  lucideMenu,
  lucideMoon,
  lucidePhone,
  lucideStar,
  lucideTicket,
  lucideUtensils,
  lucideX,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { RestaurantService } from '@core/restaurant/restaurant.service';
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
  providers: [
    provideIcons({
      lucideCalendar,
      lucideChevronRight,
      lucideClock,
      lucideMapPin,
      lucideMenu,
      lucideMoon,
      lucidePhone,
      lucideStar,
      lucideTicket,
      lucideUtensils,
      lucideX,
    }),
  ],
  templateUrl: './guest-layout.html',
})
export class GuestLayout {
  protected readonly restaurant = inject(RestaurantService);

  protected readonly shortAddress = computed(() => {
    const lines = this.restaurant.addressLines();
    if (!lines) return null;
    const city = lines.city.split(/[\s,]+/)[0];
    return city ? `${lines.street}, ${city}` : lines.street;
  });

  protected readonly phoneLinks = [
    { path: '/', label: 'Home', icon: 'lucideMoon' },
    { path: '/menu', label: 'Menu', icon: 'lucideUtensils' },
    { path: '/reviews', label: 'Reviews', icon: 'lucideStar' },
    { path: '/my-booking', label: 'My booking', icon: 'lucideTicket' },
  ];

  protected readonly links = [
    { path: '/menu', label: 'Menu' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/my-booking', label: 'My booking' },
  ];
}
