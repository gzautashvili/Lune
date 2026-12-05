import { Component, inject } from '@angular/core';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucideMapPin, lucideMoon, lucidePhone } from '@ng-icons/lucide';

@Component({
  selector: 'app-site-footer',
  imports: [NgIcon],
  providers: [provideIcons({ lucideMoon, lucideMapPin, lucideClock, lucidePhone })],
  host: { class: 'block bg-foreground text-primary-foreground' },
  template: `
    <footer
      class="page-container flex flex-col gap-8 py-12 text-sm leading-5 md:grid md:grid-cols-4 md:gap-16"
    >
      <div class="flex flex-col gap-2">
        <p class="flex items-center gap-2 font-serif text-2xl leading-7.5 italic">
          <ng-icon name="lucideMoon" size="24" class="text-brass" aria-hidden="true" />
          Lune
        </p>
        <p class="text-brass">French bistro in Old Tbilisi</p>
      </div>

      @if (restaurant.settings.value(); as settings) {
        <address class="flex items-start gap-3 not-italic">
          <ng-icon
            name="lucideMapPin"
            size="16"
            class="mt-0.5 shrink-0 text-brass"
            aria-hidden="true"
          />
          <span class="flex flex-col gap-1">
            <span>{{ restaurant.addressLines()?.street }}</span>
            <span class="opacity-70">{{ restaurant.addressLines()?.city }}</span>
          </span>
        </address>

        <div class="flex items-start gap-3">
          <ng-icon
            name="lucideClock"
            size="16"
            class="mt-0.5 shrink-0 text-brass"
            aria-hidden="true"
          />
          <p class="flex flex-col gap-1">
            <span>Every day</span>
            <span class="opacity-70">{{ restaurant.openingHours() }}</span>
          </p>
        </div>

        <div class="flex items-start gap-3">
          <ng-icon
            name="lucidePhone"
            size="16"
            class="mt-0.5 shrink-0 text-brass"
            aria-hidden="true"
          />
          <p class="flex flex-col gap-1">
            <a [href]="'tel:' + settings.phone" class="hover:underline">{{
              restaurant.displayPhone()
            }}</a>
            <a [href]="'mailto:' + settings.email" class="opacity-70 hover:underline">{{
              settings.email
            }}</a>
          </p>
        </div>
      }
    </footer>
  `,
})
export class SiteFooter {
  protected readonly restaurant = inject(RestaurantService);
}
